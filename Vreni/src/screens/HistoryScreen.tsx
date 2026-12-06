import React, {useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {BillItem, Order, OrderSummary} from '../types/Order';

interface Props {
  orders: Order[];
  orderSummary: OrderSummary;
  isLoading: boolean;
  onBack: () => void;
  onProceedToCheckout?: (order: Order) => void;
}

const ITEM_BORDER_COLORS = [
  '#B4A0E5', '#8FBCE8', '#E8B48F', '#E6A0C3', '#94C9A3',
  '#E5D38A', '#8ACFCB', '#C6A8D9', '#E9A09A',
];

const hashText = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
};

const getItemBorderColor = (
  orderId: string,
  serviceId: string,
  itemIndex: number,
  previousColor?: string,
) => {
  let colorIndex =
    hashText(`${orderId}-${serviceId}-${itemIndex}`) % ITEM_BORDER_COLORS.length;
  if (ITEM_BORDER_COLORS[colorIndex] === previousColor) {
    colorIndex = (colorIndex + 1) % ITEM_BORDER_COLORS.length;
  }
  return ITEM_BORDER_COLORS[colorIndex];
};

const getInitials = (customerName?: string) => {
  const words = (customerName || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '--';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

const GLYPHS = {
  back: '←',
  history: '◷',
  empty: '▤',
  calendar: '◫',
  phone: '☎',
  forward: '→',
  up: '⌃',
  down: '⌄',
};

const Glyph: React.FC<{name: keyof typeof GLYPHS; color: string; size: number}> = ({
  name,
  color,
  size,
}) => <Text style={{color, fontSize: size, lineHeight: size}}>{GLYPHS[name]}</Text>;

const OrderStatusTag: React.FC<{status?: Order['paymentStatus']}> = ({status}) => {
  const statusConfig =
    status === 'PENDING_PAYMENT'
      ? {label: 'Pending', backgroundColor: '#F542C8'}
      : status === 'PAYMENT_CONFIRMED'
      ? {label: 'Completed', backgroundColor: '#42F548'}
      : {label: 'Status Unknown', backgroundColor: '#EEEEEE'};

  return (
    <View accessibilityLabel={`Payment status: ${statusConfig.label}`} style={styles.statusTagWrap}>
      <View style={[styles.statusTagPoint, {borderRightColor: statusConfig.backgroundColor}]} />
      <View style={[styles.statusTagBody, {backgroundColor: statusConfig.backgroundColor}]}>
        <View style={styles.statusTagHole} />
        <Text numberOfLines={1} style={styles.statusTagText}>{statusConfig.label}</Text>
      </View>
    </View>
  );
};

interface OrderItemCardProps {
  item: BillItem;
  itemIndex: number;
  borderColor: string;
  formatPrice: (price: number) => string;
}

const OrderItemCard: React.FC<OrderItemCardProps> = ({
  item,
  itemIndex,
  borderColor,
  formatPrice,
}) => (
  <View style={[styles.itemCard, {borderColor}]}>
    <View style={styles.itemNumber}>
      <Text style={styles.itemNumberText}>{String(itemIndex + 1).padStart(2, '0')}</Text>
    </View>
    <View style={styles.itemInfo}>
      <Text numberOfLines={2} style={styles.itemName}>{item.serviceName}</Text>
      <Text style={styles.itemMeta}>{formatPrice(item.price)} × {item.quantity}</Text>
    </View>
    <Text numberOfLines={1} style={styles.itemAmount}>{formatPrice(item.amount)}</Text>
  </View>
);

const HistoryScreen: React.FC<Props> = ({
  orders,
  orderSummary,
  isLoading,
  onBack,
  onProceedToCheckout,
}) => {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const formatPrice = (price: number) => `₹${price.toLocaleString('en-IN')}`;
  const formatDate = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const toggleOrder = (orderId: string) =>
    setExpandedOrderId(currentId => (currentId === orderId ? null : orderId));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onBack}
            style={styles.headerIconButton}>
            <Glyph color="#FFFFFF" name="back" size={25} />
          </TouchableOpacity>
          <View style={styles.headerIconButton}>
            <Glyph color="#FFFFFF" name="history" size={24} />
          </View>
        </View>
        <Text style={styles.headerTitle}>Order History</Text>
        <Text style={styles.headerSubtitle}>Manage your tailoring orders</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Total</Text>
            <Text style={[styles.summaryValue, styles.summaryTotal]}>{orderSummary.totalOrders}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Pending</Text>
            <Text style={[styles.summaryValue, styles.summaryPending]}>{orderSummary.pendingOrders}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Completed</Text>
            <Text style={[styles.summaryValue, styles.summaryCompleted]}>{orderSummary.completedOrders}</Text>
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator color="#16834A" size="large" />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.stateContainer}>
          <Glyph color="#16834A" name="empty" size={42} />
          <Text style={styles.emptyTitle}>No Orders Yet</Text>
          <Text style={styles.emptyText}>Completed orders will appear here.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionHeading}>RECENT ORDERS</Text>
          {orders.map(order => {
            const expanded = expandedOrderId === order.id;
            const itemColors = order.items.reduce<string[]>((colors, item, index) => {
              colors.push(getItemBorderColor(order.id, item.serviceId, index, colors[index - 1]));
              return colors;
            }, []);
            const isPending = order.paymentStatus === 'PENDING_PAYMENT';

            return (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderTop}>
                  <View style={styles.initialsBox}>
                    <Text style={styles.initialsText}>{getInitials(order.customerName)}</Text>
                  </View>
                  <View style={styles.customerInfo}>
                    <Text numberOfLines={1} style={styles.customerName}>
                      {order.customerName?.trim() || 'Customer'}
                    </Text>
                    <Text numberOfLines={1} style={styles.orderId}>{order.id}</Text>
                  </View>
                  <Text numberOfLines={1} style={styles.orderTotal}>{formatPrice(order.totalAmount)}</Text>
                </View>
                <View style={styles.statusDateRow}>
                  <View style={styles.dateRow}>
                    <Glyph color="#5B7062" name="calendar" size={15} />
                    <Text numberOfLines={1} style={styles.dateText}>{formatDate(order.createdAt)}</Text>
                  </View>
                  <OrderStatusTag status={order.paymentStatus} />
                </View>

                {expanded && (
                  <View style={styles.details}>
                    <View style={styles.detailsDivider} />
                    <View style={styles.phoneRow}>
                      <Glyph color="#16834A" name="phone" size={16} />
                      <Text style={styles.phoneText}>{order.phoneNumber || 'Not provided'}</Text>
                    </View>
                    <View style={styles.itemsContainer}>
                      <View style={styles.itemsHeader}>
                        <Text style={styles.itemsHeading}>ORDER ITEMS</Text>
                        <Text style={styles.itemsCount}>{order.items.length}</Text>
                      </View>
                      {order.items.map((item, index) => (
                        <React.Fragment key={`${item.serviceId}-${index}`}>
                          <OrderItemCard
                            borderColor={itemColors[index]}
                            formatPrice={formatPrice}
                            item={item}
                            itemIndex={index}
                          />
                          {index < order.items.length - 1 && <View style={styles.itemDivider} />}
                        </React.Fragment>
                      ))}
                    </View>
                    <View style={styles.grandTotal}>
                      <Text style={styles.grandTotalLabel}>Grand Total</Text>
                      <Text style={styles.grandTotalAmount}>{formatPrice(order.totalAmount)}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.footer}>
                  {isPending && onProceedToCheckout && (
                    <TouchableOpacity
                      accessibilityLabel={`Proceed to checkout for order ${order.id}`}
                      accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => onProceedToCheckout(order)}
                      style={styles.proceedButton}>
                      <Text style={styles.proceedButtonText}>Proceed to Checkout</Text>
                      <Glyph color="#FFFFFF" name="forward" size={18} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    accessibilityLabel={expanded ? 'Hide order details' : 'View order details'}
                    accessibilityRole="button"
                    onPress={() => toggleOrder(order.id)}
                    style={styles.expandButton}>
                    <Text style={styles.expandText}>{expanded ? 'Hide Details' : 'View Details'}</Text>
                    <Glyph color="#16834A" name={expanded ? 'up' : 'down'} size={20} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F1F4F2'},
  header: {backgroundColor: '#103F2C', padding: 16, paddingBottom: 18},
  headerTopRow: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8},
  headerIconButton: {height: 32, justifyContent: 'center', minWidth: 32},
  headerTitle: {color: '#FFFFFF', fontSize: 26, fontWeight: 'bold'},
  headerSubtitle: {color: '#B8D6C5', fontSize: 14, marginTop: 3},
  summaryRow: {flexDirection: 'row', gap: 8, marginTop: 16},
  summaryCard: {alignItems: 'center', backgroundColor: '#24523E', borderColor: '#38644F', borderRadius: 10, borderWidth: 1, flex: 1, paddingHorizontal: 4, paddingVertical: 10},
  summaryLabel: {color: '#D7E8DE', fontSize: 10, fontWeight: '600', textAlign: 'center'},
  summaryValue: {fontSize: 20, fontWeight: 'bold', marginTop: 3},
  summaryTotal: {color: '#FFFFFF'},
  summaryPending: {color: '#FFD88A'},
  summaryCompleted: {color: '#A0E7BB'},
  content: {paddingHorizontal: 12, paddingTop: 16, paddingBottom: 24},
  sectionHeading: {color: '#526B5A', fontSize: 12, fontWeight: 'bold', letterSpacing: 0.8, marginBottom: 10},
  stateContainer: {alignItems: 'center', flex: 1, justifyContent: 'center', padding: 24},
  emptyTitle: {color: '#103F2C', fontSize: 19, fontWeight: 'bold', marginTop: 12},
  emptyText: {color: '#64786A', marginTop: 7, textAlign: 'center'},
  orderCard: {backgroundColor: '#FFFFFF', borderColor: '#CDDCD2', borderRadius: 12, borderWidth: 1, marginBottom: 12, overflow: 'hidden', paddingTop: 12},
  orderTop: {alignItems: 'center', flexDirection: 'row', paddingHorizontal: 12},
  initialsBox: {alignItems: 'center', backgroundColor: '#E6F2EA', borderRadius: 10, height: 40, justifyContent: 'center', width: 40},
  initialsText: {color: '#16834A', fontSize: 14, fontWeight: 'bold'},
  customerInfo: {flex: 1, marginHorizontal: 10},
  customerName: {color: '#103F2C', fontSize: 16, fontWeight: 'bold'},
  orderId: {color: '#64786A', fontSize: 12, marginTop: 3},
  orderTotal: {color: '#16834A', fontSize: 16, fontWeight: 'bold', maxWidth: '32%'},
  statusDateRow: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 12},
  dateRow: {alignItems: 'center', flex: 1, flexDirection: 'row', marginRight: 8},
  dateText: {color: '#5B7062', fontSize: 12, marginLeft: 5},
  statusTagWrap: {alignItems: 'center', flexDirection: 'row', height: 29},
  statusTagPoint: {borderBottomWidth: 14.5, borderBottomColor: 'transparent', borderRightWidth: 10, borderTopWidth: 14.5, borderTopColor: 'transparent', height: 0, width: 0},
  statusTagBody: {alignItems: 'center', borderBottomRightRadius: 5, borderTopRightRadius: 5, flexDirection: 'row', height: 29, justifyContent: 'center', minWidth: 82, paddingHorizontal: 9},
  statusTagHole: {backgroundColor: '#FFFFFF', borderRadius: 4, height: 7, marginRight: 6, width: 7},
  statusTagText: {color: '#000000', fontSize: 12, fontWeight: '600'},
  details: {paddingHorizontal: 12},
  detailsDivider: {backgroundColor: '#DCE5DF', height: 1, marginTop: 13},
  phoneRow: {alignItems: 'center', flexDirection: 'row', marginVertical: 12},
  phoneText: {color: '#4F6456', fontSize: 13, marginLeft: 7},
  itemsContainer: {backgroundColor: '#F4F7F5', borderColor: '#DCE6DF', borderRadius: 9, borderWidth: 1, padding: 8},
  itemsHeader: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8},
  itemsHeading: {color: '#103F2C', fontSize: 12, fontWeight: 'bold'},
  itemsCount: {color: '#16834A', fontSize: 12, fontWeight: 'bold'},
  itemCard: {alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1.5, flexDirection: 'row', padding: 12},
  itemNumber: {alignItems: 'center', backgroundColor: '#E9F3EC', borderRadius: 6, height: 30, justifyContent: 'center', width: 30},
  itemNumberText: {color: '#16834A', fontSize: 11, fontWeight: 'bold'},
  itemInfo: {flex: 1, marginHorizontal: 9},
  itemName: {color: '#233D2A', fontSize: 14, fontWeight: '600'},
  itemMeta: {color: '#6B7D70', fontSize: 12, marginTop: 3},
  itemAmount: {color: '#103F2C', fontSize: 13, fontWeight: 'bold', maxWidth: '30%'},
  itemDivider: {backgroundColor: '#D6E1D9', height: 1, marginVertical: 8},
  grandTotal: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginVertical: 14},
  grandTotalLabel: {color: '#103F2C', fontSize: 15, fontWeight: 'bold'},
  grandTotalAmount: {color: '#16834A', fontSize: 18, fontWeight: 'bold'},
  footer: {backgroundColor: '#F8FAF9', marginTop: 13, paddingHorizontal: 12, paddingVertical: 8},
  proceedButton: {alignItems: 'center', backgroundColor: '#16834A', borderRadius: 8, flexDirection: 'row', justifyContent: 'center', minHeight: 44},
  proceedButtonText: {color: '#FFFFFF', fontSize: 14, fontWeight: '600', marginRight: 7},
  expandButton: {alignItems: 'center', flexDirection: 'row', justifyContent: 'center', minHeight: 38},
  expandText: {color: '#16834A', fontSize: 13, fontWeight: '600', marginRight: 3},
});

export default HistoryScreen;
