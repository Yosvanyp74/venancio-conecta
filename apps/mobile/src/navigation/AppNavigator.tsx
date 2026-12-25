import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { merchantOrdersApi } from '@/api/merchant';
import { useAuthStore } from '@/store/authStore';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { useCalendarSync } from '@/hooks/useCalendarSync';
import { useSyncLanguage } from '@/hooks/useSyncLanguage';
import { useOrdersRealtime } from '@/utils/ordersSocket';
import { usePushNotifications } from '@/utils/pushNotifications';
import { colors } from '@/theme';
import type {
  AppTabParamList,
  HomeStackParamList,
  SearchStackParamList,
  MessagesStackParamList,
  ProfileStackParamList,
} from '@/types';
import type { MerchantStackParamList } from '@/types/merchant';

// === Screen imports ===
import { withAccount } from '@/components/common/GuestGate';
import AlertsScreen from '@/screens/alerts/AlertsScreen';
import HomeScreen from '@/screens/home/HomeScreen';
import CategoriesScreen from '@/screens/home/CategoriesScreen';
import CategoryListingsScreen from '@/screens/home/CategoryListingsScreen';
import ListingsScreen from '@/screens/listings/ListingsScreen';
import ListingDetailScreen from '@/screens/listings/ListingDetailScreen';
import CreateListingScreen from '@/screens/listings/CreateListingScreen';
import EditListingScreen from '@/screens/listings/EditListingScreen';
import BusinessesScreen from '@/screens/businesses/BusinessesScreen';
import BusinessDetailScreen from '@/screens/businesses/BusinessDetailScreen';
import EventsScreen from '@/screens/events/EventsScreen';
import EventDetailScreen from '@/screens/events/EventDetailScreen';
import PublicUtilitiesScreen from '@/screens/utilities/PublicUtilitiesScreen';
import JobsScreen from '@/screens/jobs/JobsScreen';
import DayJobApplicantsScreen from '@/screens/jobs/DayJobApplicantsScreen';
import DayJobFormScreen from '@/screens/jobs/DayJobFormScreen';
import MyDayJobsScreen from '@/screens/jobs/MyDayJobsScreen';
import JobDetailScreen from '@/screens/jobs/JobDetailScreen';
import CouponsScreen from '@/screens/coupons/CouponsScreen';
import CouponDetailScreen from '@/screens/coupons/CouponDetailScreen';
import SearchScreen from '@/screens/search/SearchScreen';
import ConversationsScreen from '@/screens/messages/ConversationsScreen';
import ChatScreen from '@/screens/messages/ChatScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import SellerProfileScreen from '@/screens/profile/SellerProfileScreen';
import EditProfileScreen from '@/screens/profile/EditProfileScreen';
import MyListingsScreen from '@/screens/profile/MyListingsScreen';
import FavoritesScreen from '@/screens/profile/FavoritesScreen';
import SettingsScreen from '@/screens/profile/SettingsScreen';
import LegalScreen from '@/screens/profile/LegalScreen';
import NotificationsScreen from '@/screens/profile/NotificationsScreen';
import CreateBusinessScreen from '@/screens/profile/CreateBusinessScreen';
import CartScreen from '@/screens/marketplace/CartScreen';
import MyOrdersScreen from '@/screens/marketplace/MyOrdersScreen';
import OrderDetailScreen from '@/screens/marketplace/OrderDetailScreen';
import MerchantHomeScreen from '@/screens/merchant/MerchantHomeScreen';
import MerchantOrdersScreen from '@/screens/merchant/MerchantOrdersScreen';
import MerchantOrderDetailScreen from '@/screens/merchant/MerchantOrderDetailScreen';
import MerchantProductsScreen from '@/screens/merchant/MerchantProductsScreen';
import MerchantProductFormScreen from '@/screens/merchant/MerchantProductFormScreen';
import MerchantCouponsScreen from '@/screens/merchant/MerchantCouponsScreen';
import MerchantCouponFormScreen from '@/screens/merchant/MerchantCouponFormScreen';
import MerchantEventsScreen from '@/screens/merchant/MerchantEventsScreen';
import MerchantEventFormScreen from '@/screens/merchant/MerchantEventFormScreen';
import MerchantJobsScreen from '@/screens/merchant/MerchantJobsScreen';
import MerchantJobFormScreen from '@/screens/merchant/MerchantJobFormScreen';
import MerchantApplicationsScreen from '@/screens/merchant/MerchantApplicationsScreen';
import MerchantPlanScreen from '@/screens/merchant/MerchantPlanScreen';
import MerchantAdsScreen from '@/screens/merchant/MerchantAdsScreen';
import MerchantBannerFormScreen from '@/screens/merchant/MerchantBannerFormScreen';
import PaymentScreen from '@/screens/payments/PaymentScreen';
import VerifyEmailScreen, { withVerifiedEmail } from '@/screens/profile/VerifyEmailScreen';
import PlansScreen from '@/screens/profile/PlansScreen';
import MerchantSettingsScreen from '@/screens/merchant/MerchantSettingsScreen';

// Publicar pide el correo confirmado (fuera de los componentes: si se crearan al pintar, se reiniciarían)
const CreateListing = withVerifiedEmail(CreateListingScreen);
const DayJobForm = withVerifiedEmail(DayJobFormScreen);
const CreateBusiness = withVerifiedEmail(CreateBusinessScreen);

// ============================================
// Home Stack
// ============================================
const HomeStack = createStackNavigator<HomeStackParamList>();

const HomeStackNavigator: React.FC = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={HomeScreen} />
    <HomeStack.Screen name="ListingDetail" component={ListingDetailScreen} />
    <HomeStack.Screen name="EditListing" component={EditListingScreen} />
    <HomeStack.Screen name="SellerProfile" component={SellerProfileScreen} />
    <HomeStack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
    <HomeStack.Screen name="EventDetail" component={EventDetailScreen} />
    <HomeStack.Screen name="JobDetail" component={JobDetailScreen} />
    <HomeStack.Screen name="CouponDetail" component={CouponDetailScreen} />
    <HomeStack.Screen name="Categories" component={CategoriesScreen} />
    <HomeStack.Screen name="CategoryListings" component={CategoryListingsScreen} />
    <HomeStack.Screen name="Listings" component={ListingsScreen} />
    <HomeStack.Screen name="Businesses" component={BusinessesScreen} />
    <HomeStack.Screen name="Events" component={EventsScreen} />
    <HomeStack.Screen name="Jobs" component={JobsScreen} />
    <HomeStack.Screen name="PublicUtilities" component={PublicUtilitiesScreen} />
    <HomeStack.Screen name="Coupons" component={CouponsScreen} />
    <HomeStack.Screen name="Cart" component={CartScreen} />
    <HomeStack.Screen name="OrderDetail" component={OrderDetailScreen} />
  </HomeStack.Navigator>
);

// ============================================
// Search Stack
// ============================================
const SearchStack = createStackNavigator<SearchStackParamList>();

const SearchStackNavigator: React.FC = () => (
  <SearchStack.Navigator screenOptions={{ headerShown: false }}>
    <SearchStack.Screen name="Search" component={SearchScreen} />
    <SearchStack.Screen name="ListingDetail" component={ListingDetailScreen} />
    <SearchStack.Screen name="EditListing" component={EditListingScreen} />
    <SearchStack.Screen name="SellerProfile" component={SellerProfileScreen as any} />
    <SearchStack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
    <SearchStack.Screen name="EventDetail" component={EventDetailScreen as any} />
    <SearchStack.Screen name="JobDetail" component={JobDetailScreen as any} />
    <SearchStack.Screen name="Cart" component={CartScreen as any} />
    <SearchStack.Screen name="OrderDetail" component={OrderDetailScreen as any} />
  </SearchStack.Navigator>
);

// ============================================
// Create Stack
// ============================================
type CreateStackParamList = {
  CreateListing: undefined;
};

const CreateStack = createStackNavigator<CreateStackParamList>();

const CreateStackNavigator: React.FC = () => (
  <CreateStack.Navigator screenOptions={{ headerShown: false }}>
    <CreateStack.Screen name="CreateListing" component={CreateListing} />
  </CreateStack.Navigator>
);

// ============================================
// Messages Stack
// ============================================
const MessagesStack = createStackNavigator<MessagesStackParamList>();

const MessagesStackNavigator: React.FC = () => (
  <MessagesStack.Navigator screenOptions={{ headerShown: false }}>
    <MessagesStack.Screen name="Conversations" component={ConversationsScreen} />
    <MessagesStack.Screen name="Chat" component={ChatScreen} />
  </MessagesStack.Navigator>
);

// ============================================
// Profile Stack
// ============================================
const ProfileStack = createStackNavigator<ProfileStackParamList>();

const ProfileStackNavigator: React.FC = () => (
  <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
    <ProfileStack.Screen name="Profile" component={ProfileScreen} />
    <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} />
    <ProfileStack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
    <ProfileStack.Screen name="MyListings" component={MyListingsScreen} />
    <ProfileStack.Screen name="MyDayJobs" component={MyDayJobsScreen} />
    <ProfileStack.Screen name="DayJobForm" component={DayJobForm} />
    <ProfileStack.Screen name="DayJobApplicants" component={DayJobApplicantsScreen} />
    <ProfileStack.Screen name="JobDetail" component={JobDetailScreen as any} />
    <ProfileStack.Screen name="ListingDetail" component={ListingDetailScreen as any} />
    <ProfileStack.Screen name="EditListing" component={EditListingScreen} />
    <ProfileStack.Screen name="SellerProfile" component={SellerProfileScreen as any} />
    <ProfileStack.Screen name="BusinessDetail" component={BusinessDetailScreen as any} />
    <ProfileStack.Screen name="Favorites" component={FavoritesScreen} />
    <ProfileStack.Screen name="Alerts" component={AlertsScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    <ProfileStack.Screen name="Legal" component={LegalScreen} />
    <ProfileStack.Screen name="Notifications" component={NotificationsScreen} />
    <ProfileStack.Screen name="CreateListing" component={CreateListing} />
    <ProfileStack.Screen name="CreateBusiness" component={CreateBusiness} />
    <ProfileStack.Screen name="Plans" component={PlansScreen} />
    <ProfileStack.Screen name="Payment" component={PaymentScreen} />
    <ProfileStack.Screen name="MyOrders" component={MyOrdersScreen} />
    <ProfileStack.Screen name="Cart" component={CartScreen as any} />
    <ProfileStack.Screen name="OrderDetail" component={OrderDetailScreen as any} />
  </ProfileStack.Navigator>
);

// ============================================
// Merchant Stack (solo para usuarios con negocio)
// ============================================
const MerchantStack = createStackNavigator<MerchantStackParamList>();

const MerchantStackNavigator: React.FC = () => (
  <MerchantStack.Navigator screenOptions={{ headerShown: false }}>
    <MerchantStack.Screen name="MerchantHome" component={MerchantHomeScreen} />
    <MerchantStack.Screen name="MerchantOrders" component={MerchantOrdersScreen} />
    <MerchantStack.Screen name="MerchantOrderDetail" component={MerchantOrderDetailScreen} />
    <MerchantStack.Screen name="MerchantProducts" component={MerchantProductsScreen} />
    <MerchantStack.Screen name="MerchantProductForm" component={MerchantProductFormScreen} />
    <MerchantStack.Screen name="MerchantCoupons" component={MerchantCouponsScreen} />
    <MerchantStack.Screen name="MerchantCouponForm" component={MerchantCouponFormScreen} />
    <MerchantStack.Screen name="MerchantJobs" component={MerchantJobsScreen} />
    <MerchantStack.Screen name="MerchantJobForm" component={MerchantJobFormScreen} />
    <MerchantStack.Screen name="MerchantApplications" component={MerchantApplicationsScreen} />
    <MerchantStack.Screen name="MerchantEvents" component={MerchantEventsScreen} />
    <MerchantStack.Screen name="MerchantEventForm" component={MerchantEventFormScreen} />
    <MerchantStack.Screen name="MerchantPlan" component={MerchantPlanScreen} />
    <MerchantStack.Screen name="MerchantAds" component={MerchantAdsScreen} />
    <MerchantStack.Screen name="MerchantBannerForm" component={MerchantBannerFormScreen} />
    <MerchantStack.Screen name="Payment" component={PaymentScreen} />
    <MerchantStack.Screen name="MerchantSettings" component={MerchantSettingsScreen} />
  </MerchantStack.Navigator>
);

// Avisos en vivo de pedidos nuevos o cambiados: solo marcan los datos como viejos y las pantallas vuelven a pedirlos.
function MerchantRealtimeSync({ businessId }: { businessId: string }) {
  const queryClient = useQueryClient();
  useOrdersRealtime(
    () => queryClient.invalidateQueries({ queryKey: ['merchant'], predicate: (q) => q.queryKey[1] !== 'businesses' }),
    true,
    businessId,
  );
  return null;
}

// Pestañas que necesitan cuenta (fuera del componente: si se crearan al pintar, se reiniciarían)
const CreateTab = withAccount(CreateStackNavigator, 'create');
const MessagesTab = withAccount(MessagesStackNavigator, 'messages');
const ProfileTab = withAccount(ProfileStackNavigator, 'profile');

// ============================================
// Bottom Tab Navigator
// ============================================
const Tab = createBottomTabNavigator<AppTabParamList>();

const TAB_ICONS: Record<
  keyof AppTabParamList,
  { focused: keyof typeof Ionicons.glyphMap; unfocused: keyof typeof Ionicons.glyphMap }
> = {
  HomeTab: { focused: 'home', unfocused: 'home-outline' },
  SearchTab: { focused: 'search', unfocused: 'search-outline' },
  CreateTab: { focused: 'add-circle', unfocused: 'add-circle-outline' },
  MessagesTab: { focused: 'chatbubbles', unfocused: 'chatbubbles-outline' },
  BusinessTab: { focused: 'storefront', unfocused: 'storefront-outline' },
  ProfileTab: { focused: 'person', unfocused: 'person-outline' },
};

// Al salir de Perfil se vuelve a su pantalla principal, salvo con un formulario o un pago a medias.
const PROFILE_FORMS = ['EditProfile', 'CreateListing', 'EditListing', 'CreateBusiness', 'Payment'];

const TAB_LABEL_KEYS: Record<keyof AppTabParamList, string> = {
  HomeTab: 'mobile.tabs.home',
  SearchTab: 'mobile.tabs.search',
  CreateTab: 'mobile.tabs.create',
  MessagesTab: 'mobile.tabs.messages',
  BusinessTab: 'mobile.tabs.business',
  ProfileTab: 'mobile.tabs.profile',
};

const AppNavigator: React.FC = () => {
  const { t } = useTranslation();
  const { business } = useCurrentBusiness();
  usePushNotifications(!!business, useAuthStore((s) => s.user?.id));
  useSyncLanguage();
  useCalendarSync();
  // Insignia con los pedidos nuevos sin atender (comparte caché con el tablero de pedidos).
  const { data: pending } = useQuery({
    queryKey: ['merchant', 'orders', business?.id, 'active'],
    queryFn: () => merchantOrdersApi.list(business!.id, { active: true, limit: 100 }),
    enabled: !!business,
    select: (d) => d.data.filter((o) => o.status === 'PENDING').length,
  });
  return (
    <>
    {business && <MerchantRealtimeSync businessId={business.id} />}
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabel: t(TAB_LABEL_KEYS[route.name]),
        tabBarStyle: { borderTopColor: colors.border },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          const iconName = focused ? icons.focused : icons.unfocused;
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} />
      <Tab.Screen name="SearchTab" component={SearchStackNavigator} />
      <Tab.Screen name="CreateTab" component={CreateTab} />
      <Tab.Screen name="MessagesTab" component={MessagesTab} />
      {business && (
        <Tab.Screen
          name="BusinessTab"
          component={MerchantStackNavigator}
          options={{ tabBarBadge: pending ? pending : undefined, tabBarBadgeStyle: { backgroundColor: colors.secondary } }}
        />
      )}
      <Tab.Screen
        name="ProfileTab"
        component={ProfileTab}
        options={({ route }) => ({
          popToTopOnBlur: !PROFILE_FORMS.includes(getFocusedRouteNameFromRoute(route) ?? 'Profile'),
        })}
      />
    </Tab.Navigator>
    </>
  );
};

export default AppNavigator;
