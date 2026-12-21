import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme';
import type {
  AppTabParamList,
  HomeStackParamList,
  SearchStackParamList,
  MessagesStackParamList,
  ProfileStackParamList,
} from '@/types';

// === Screen imports ===
import HomeScreen from '@/screens/home/HomeScreen';
import CategoriesScreen from '@/screens/home/CategoriesScreen';
import CategoryListingsScreen from '@/screens/home/CategoryListingsScreen';
import ListingsScreen from '@/screens/listings/ListingsScreen';
import ListingDetailScreen from '@/screens/listings/ListingDetailScreen';
import CreateListingScreen from '@/screens/listings/CreateListingScreen';
import BusinessesScreen from '@/screens/businesses/BusinessesScreen';
import BusinessDetailScreen from '@/screens/businesses/BusinessDetailScreen';
import EventsScreen from '@/screens/events/EventsScreen';
import EventDetailScreen from '@/screens/events/EventDetailScreen';
import JobsScreen from '@/screens/jobs/JobsScreen';
import JobDetailScreen from '@/screens/jobs/JobDetailScreen';
import CouponsScreen from '@/screens/coupons/CouponsScreen';
import CouponDetailScreen from '@/screens/coupons/CouponDetailScreen';
import SearchScreen from '@/screens/search/SearchScreen';
import ConversationsScreen from '@/screens/messages/ConversationsScreen';
import ChatScreen from '@/screens/messages/ChatScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import EditProfileScreen from '@/screens/profile/EditProfileScreen';
import MyListingsScreen from '@/screens/profile/MyListingsScreen';
import FavoritesScreen from '@/screens/profile/FavoritesScreen';
import SettingsScreen from '@/screens/profile/SettingsScreen';
import NotificationsScreen from '@/screens/profile/NotificationsScreen';
import CreateBusinessScreen from '@/screens/profile/CreateBusinessScreen';
import CartScreen from '@/screens/marketplace/CartScreen';
import MyOrdersScreen from '@/screens/marketplace/MyOrdersScreen';
import OrderDetailScreen from '@/screens/marketplace/OrderDetailScreen';

// ============================================
// Home Stack
// ============================================
const HomeStack = createStackNavigator<HomeStackParamList>();

const HomeStackNavigator: React.FC = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={HomeScreen} />
    <HomeStack.Screen name="ListingDetail" component={ListingDetailScreen} />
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
    <SearchStack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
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
    <CreateStack.Screen name="CreateListing" component={CreateListingScreen} />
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
    <ProfileStack.Screen name="MyListings" component={MyListingsScreen} />
    <ProfileStack.Screen name="Favorites" component={FavoritesScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    <ProfileStack.Screen name="Notifications" component={NotificationsScreen} />
    <ProfileStack.Screen name="CreateListing" component={CreateListingScreen} />
    <ProfileStack.Screen name="CreateBusiness" component={CreateBusinessScreen} />
    <ProfileStack.Screen name="MyOrders" component={MyOrdersScreen} />
    <ProfileStack.Screen name="Cart" component={CartScreen as any} />
    <ProfileStack.Screen name="OrderDetail" component={OrderDetailScreen as any} />
  </ProfileStack.Navigator>
);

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
  ProfileTab: { focused: 'person', unfocused: 'person-outline' },
};

const TAB_LABEL_KEYS: Record<keyof AppTabParamList, string> = {
  HomeTab: 'mobile.tabs.home',
  SearchTab: 'mobile.tabs.search',
  CreateTab: 'mobile.tabs.create',
  MessagesTab: 'mobile.tabs.messages',
  ProfileTab: 'mobile.tabs.profile',
};

const AppNavigator: React.FC = () => {
  const { t } = useTranslation();
  return (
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
      <Tab.Screen name="CreateTab" component={CreateStackNavigator} />
      <Tab.Screen name="MessagesTab" component={MessagesStackNavigator} />
      <Tab.Screen name="ProfileTab" component={ProfileStackNavigator} />
    </Tab.Navigator>
  );
};

export default AppNavigator;
