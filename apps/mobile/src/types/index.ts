// Los tipos de dominio viven en shared/types (fuente única para las cuatro apps).
// Aquí solo queda lo propio de la app móvil: la navegación.
import type { NavigatorScreenParams } from '@react-navigation/native';

export * from '@shared/types';

// ============================================
// NAVIGATION TYPES
// ============================================

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  App: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type AppTabParamList = {
  HomeTab: undefined;
  SearchTab: undefined;
  CreateTab: undefined;
  MessagesTab: undefined;
  BusinessTab: undefined;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  Categories: undefined;
  CategoryListings: { categoryId: string; categoryName: string };
  ListingDetail: { id: string };
  EditListing: { id: string };
  SellerProfile: { id: string };
  BusinessDetail: { id: string };
  EventDetail: { id: string };
  JobDetail: { id: string };
  CouponDetail: { id: string };
  Listings: { categoryId?: string };
  Businesses: undefined;
  Events: undefined;
  Jobs: undefined;
  PublicUtilities: undefined;
  Coupons: undefined;
  Cart: undefined;
  OrderDetail: { id: string };
};

export type SearchStackParamList = {
  Search: undefined;
  EventDetail: { id: string };
  JobDetail: { id: string };
  ListingDetail: { id: string };
  EditListing: { id: string };
  SellerProfile: { id: string };
  BusinessDetail: { id: string };
  Cart: undefined;
  OrderDetail: { id: string };
};

export type MessagesStackParamList = {
  Conversations: undefined;
  Chat: { userId: string; userName: string; userAvatar?: string };
};

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  VerifyEmail: undefined;
  MyListings: undefined;
  MyDayJobs: undefined;
  DayJobForm: { id: string } | undefined;
  DayJobApplicants: { id: string; title: string };
  JobDetail: { id: string };
  ListingDetail: { id: string };
  EditListing: { id: string };
  SellerProfile: { id: string };
  BusinessDetail: { id: string };
  Favorites: undefined;
  Alerts: undefined;
  Settings: undefined;
  Legal: { doc: 'terms' | 'privacy' };
  Notifications: undefined;
  CreateListing: undefined;
  CreateBusiness: undefined;
  Plans: undefined;
  Payment: { id: string };
  MyOrders: undefined;
  Cart: undefined;
  OrderDetail: { id: string };
};
