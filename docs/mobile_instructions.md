# Instrucciones App Móvil - React Native (Expo)

## 📋 Descripción

Aplicación móvil nativa para iOS y Android usando React Native con Expo. Experiencia optimizada para móvil con navegación fluida, notificaciones push, geolocalización, cámara, y funcionalidad offline básica.

## 🎯 Tecnologías Principales

- **React Native** con **Expo** (Managed Workflow)
- **TypeScript**
- **React Navigation** 6+
- **Expo Router** (opcional, file-based routing)
- **Zustand** para estado global
- **TanStack Query** para server state
- **Axios** para HTTP
- **Socket.io-client** para chat
- **Expo Notifications** para push
- **Expo Location** para geolocalización
- **Expo Image Picker** para fotos
- **AsyncStorage** para persistencia local
- **React Native Maps** para mapas
- **React Native Reanimated** para animaciones

## 🏗️ Estructura del Proyecto

```
mobile/
├── src/
│   ├── navigation/
│   │   ├── index.tsx                     # Root navigator
│   │   ├── AuthNavigator.tsx
│   │   ├── AppNavigator.tsx
│   │   └── linking.ts                    # Deep linking config
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── RegisterScreen.tsx
│   │   │   ├── ForgotPasswordScreen.tsx
│   │   │   └── VerifyPhoneScreen.tsx
│   │   ├── home/
│   │   │   ├── HomeScreen.tsx
│   │   │   ├── CategoriesScreen.tsx
│   │   │   └── SearchScreen.tsx
│   │   ├── listings/
│   │   │   ├── ListingsScreen.tsx
│   │   │   ├── ListingDetailScreen.tsx
│   │   │   ├── CreateListingScreen.tsx
│   │   │   ├── EditListingScreen.tsx
│   │   │   └── MyListingsScreen.tsx
│   │   ├── businesses/
│   │   │   ├── BusinessesScreen.tsx
│   │   │   ├── BusinessDetailScreen.tsx
│   │   │   ├── CreateBusinessScreen.tsx
│   │   │   └── MyBusinessScreen.tsx
│   │   ├── events/
│   │   │   ├── EventsScreen.tsx
│   │   │   ├── EventDetailScreen.tsx
│   │   │   └── EventCalendarScreen.tsx
│   │   ├── jobs/
│   │   │   ├── JobsScreen.tsx
│   │   │   ├── JobDetailScreen.tsx
│   │   │   └── JobApplicationScreen.tsx
│   │   ├── coupons/
│   │   │   ├── CouponsScreen.tsx
│   │   │   └── CouponDetailScreen.tsx
│   │   ├── messages/
│   │   │   ├── ConversationsScreen.tsx
│   │   │   └── ChatScreen.tsx
│   │   ├── profile/
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── EditProfileScreen.tsx
│   │   │   ├── FavoritesScreen.tsx
│   │   │   ├── SettingsScreen.tsx
│   │   │   └── NotificationsScreen.tsx
│   │   └── notifications/
│   │       └── NotificationsScreen.tsx
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorState.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   ├── FilterButton.tsx
│   │   │   ├── SortButton.tsx
│   │   │   └── RefreshControl.tsx
│   │   ├── listings/
│   │   │   ├── ListingCard.tsx
│   │   │   ├── ListingList.tsx
│   │   │   ├── ListingFilters.tsx
│   │   │   ├── ImageCarousel.tsx
│   │   │   ├── PriceTag.tsx
│   │   │   └── FavoriteButton.tsx
│   │   ├── businesses/
│   │   │   ├── BusinessCard.tsx
│   │   │   ├── BusinessList.tsx
│   │   │   ├── BusinessHeader.tsx
│   │   │   ├── OpeningHours.tsx
│   │   │   └── FollowButton.tsx
│   │   ├── events/
│   │   │   ├── EventCard.tsx
│   │   │   ├── EventList.tsx
│   │   │   └── RSVPButton.tsx
│   │   ├── jobs/
│   │   │   ├── JobCard.tsx
│   │   │   ├── JobList.tsx
│   │   │   └── ApplyButton.tsx
│   │   ├── chat/
│   │   │   ├── ConversationItem.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   └── TypingIndicator.tsx
│   │   ├── forms/
│   │   │   ├── FormInput.tsx
│   │   │   ├── FormTextArea.tsx
│   │   │   ├── FormSelect.tsx
│   │   │   ├── FormCheckbox.tsx
│   │   │   ├── FormDatePicker.tsx
│   │   │   ├── ImagePicker.tsx
│   │   │   └── LocationPicker.tsx
│   │   ├── layout/
│   │   │   ├── Screen.tsx                # Wrapper con SafeArea
│   │   │   ├── Header.tsx
│   │   │   └── TabBar.tsx
│   │   └── modals/
│   │       ├── FilterModal.tsx
│   │       ├── ShareModal.tsx
│   │       ├── ReportModal.tsx
│   │       └── ConfirmModal.tsx
│   ├── api/
│   │   ├── client.ts                     # Axios instance
│   │   ├── auth.ts
│   │   ├── listings.ts
│   │   ├── businesses.ts
│   │   ├── events.ts
│   │   ├── jobs.ts
│   │   ├── messages.ts
│   │   ├── notifications.ts
│   │   └── uploads.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useListings.ts
│   │   ├── useBusinesses.ts
│   │   ├── useSocket.ts
│   │   ├── useNotifications.ts
│   │   ├── usePushNotifications.ts
│   │   ├── useGeolocation.ts
│   │   ├── useImagePicker.ts
│   │   ├── useDebounce.ts
│   │   └── useOrientation.ts
│   ├── store/
│   │   ├── authStore.ts                  # Zustand
│   │   ├── chatStore.ts
│   │   ├── notificationStore.ts
│   │   └── filterStore.ts
│   ├── utils/
│   │   ├── storage.ts                    # AsyncStorage wrapper
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   ├── permissions.ts
│   │   ├── linking.ts                    # Deep linking helpers
│   │   └── constants.ts
│   ├── theme/
│   │   ├── colors.ts
│   │   ├── spacing.ts
│   │   ├── typography.ts
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts
│   └── services/
│       ├── pushNotifications.ts
│       ├── geolocation.ts
│       └── analytics.ts
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
├── app.json
├── eas.json                              # Expo Application Services
├── .env.example
├── babel.config.js
├── tsconfig.json
└── package.json
```

## 🚀 Instalación y Configuración

### 1. Crear Proyecto Expo

```bash
# Crear proyecto con Expo CLI
npx create-expo-app mobile --template blank-typescript
cd mobile

# Instalar dependencias principales
npm install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
npm install axios
npm install socket.io-client
npm install @tanstack/react-query
npm install zustand
npm install react-hook-form @hookform/resolvers zod
npm install date-fns
npm install @react-native-async-storage/async-storage

# Expo packages
npx expo install expo-location
npx expo install expo-image-picker
npx expo install expo-camera
npx expo install expo-notifications
npx expo install expo-device
npx expo install expo-constants
npx expo install expo-linking
npx expo install expo-status-bar
npx expo install expo-splash-screen
npx expo install expo-font
npx expo install expo-updates

# Maps
npm install react-native-maps

# UI Libraries
npm install react-native-reanimated
npm install react-native-gesture-handler
npm install react-native-svg

# Utilities
npm install react-native-toast-message
npm install react-native-modal
npm install react-native-calendars
```

### 2. Configurar app.json

```json
{
  "expo": {
    "name": "Super App Local",
    "slug": "superapp-local",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "updates": {
      "fallbackToCacheTimeout": 0,
      "url": "https://u.expo.dev/your-project-id"
    },
    "assetBundlePatterns": [
      "**/*"
    ],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.yourcompany.superapp",
      "infoPlist": {
        "NSLocationWhenInUseUsageDescription": "Necesitamos tu ubicación para mostrarte publicaciones cercanas",
        "NSCameraUsageDescription": "Necesitamos acceso a tu cámara para tomar fotos de tus productos",
        "NSPhotoLibraryUsageDescription": "Necesitamos acceso a tus fotos para que puedas subir imágenes"
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#FFFFFF"
      },
      "package": "com.yourcompany.superapp",
      "permissions": [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE"
      ],
      "googleServicesFile": "./google-services.json"
    },
    "plugins": [
      "expo-notifications",
      "expo-location",
      [
        "expo-image-picker",
        {
          "photosPermission": "Permitir acceso a fotos"
        }
      ]
    ],
    "notification": {
      "icon": "./assets/notification-icon.png",
      "color": "#3B82F6",
      "androidMode": "default",
      "androidCollapsedTitle": "Super App"
    },
    "extra": {
      "eas": {
        "projectId": "your-project-id"
      }
    }
  }
}
```

### 3. Variables de Entorno

Crear `.env`:

```env
API_URL=http://localhost:3001/api
SOCKET_URL=http://localhost:3001
GOOGLE_MAPS_API_KEY=your-google-maps-key
```

Usar con Expo:

```bash
npm install react-native-dotenv
```

## 📱 Navegación

### Stack Navigator Setup

```typescript
// navigation/index.tsx
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '@/store/authStore';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';

const Stack = createStackNavigator();

export default function RootNavigator() {
  const { isAuthenticated } = useAuthStore();
  
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="App" component={AppNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

### App Navigator (Bottom Tabs)

```typescript
// navigation/AppNavigator.tsx
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Search') {
            iconName = focused ? 'search' : 'search-outline';
          } else if (route.name === 'Create') {
            iconName = 'add-circle';
          } else if (route.name === 'Messages') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen 
        name="Create" 
        component={CreateListingScreen}
        options={{
          tabBarButton: (props) => <CreateButton {...props} />
        }}
      />
      <Tab.Screen name="Messages" component={ConversationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
```

## 🏠 Screens Principales

### 1. Home Screen

**Componentes:**
- **Header:**
  - Logo
  - Location dropdown (ciudad actual)
  - Notifications bell (badge si hay no leídas)

- **SearchBar:**
  - Placeholder: "¿Qué estás buscando?"
  - Navigate to SearchScreen on focus

- **Categories Horizontal Scroll:**
  - IconButton + Label
  - 8-10 categorías principales

- **Featured Listings Carousel:**
  - Auto-scroll
  - Dots indicator

- **Recent Listings:**
  - FlatList con ListingCard
  - Pull to refresh
  - Infinite scroll
  - onEndReached: cargar más

**Performance:**
- windowSize en FlatList
- getItemLayout para fixed heights
- removeClippedSubviews
- maxToRenderPerBatch

### 2. Listings Screen

**Layout:**
- Sticky header con filtros
- FlatList de ListingCard
- numColumns={2} (grid)

**Filtros (bottom sheet):**
- Categoría
- Precio min/max (range slider)
- Ubicación (km slider)
- Ordenar por

**Pull to refresh**
**Infinite scroll**

### 3. Listing Detail Screen

**Layout:**
- **Image Carousel** (full width)
  - Pagination dots
  - Zoom on pinch
  
- **Content (ScrollView):**
  - Price (grande, destacado)
  - Title (bold, 20px)
  - Location + Distance
  - Description (expandible)
  - Published date
  - Views count
  
- **Seller Card:**
  - Avatar + Name + Rating
  - "Ver perfil" button
  
- **Similar Listings** (horizontal scroll)

**Sticky Footer:**
- Favorite button
- Share button
- "Contactar" button (CTA)

**Acciones:**
- Share: Expo Sharing
- Favorite: Toggle + animation
- Contact: Navigate to chat

### 4. Create Listing Screen

**Multi-step form con indicador de progreso:**

**Step 1: Imágenes**
- Expo ImagePicker
- Grid preview (reordenar)
- Min 1, Max 10
- "Siguiente" cuando hay al menos 1

**Step 2: Detalles**
- Título (Input)
- Categoría (Select/Picker)
- Precio (NumericInput)
- ¿Negociable? (Switch)
- Descripción (TextArea)

**Step 3: Ubicación**
- Usar ubicación actual (button)
- O buscar manualmente (autocomplete)
- Mapa preview

**Step 4: Revisión**
- Preview de cómo se verá
- "Publicar" button

**Guardar como borrador** en cualquier paso

### 5. Business Detail Screen

**Animated Header:**
- Cover image (parallax)
- Logo (sticky on scroll)
- Follow button

**Tabs:**
- Inicio
- Productos
- Eventos
- Cupones
- Contacto

**Tab: Inicio**
- Descripción
- Horarios (con indicador de abierto/cerrado)
- Ubicación + mapa
- Rating + reviews

**Tab: Productos**
- Grid de listings

**Tab: Contacto**
- Botones:
  - 📞 Llamar
  - 💬 WhatsApp
  - 📧 Email
  - 🌐 Website
- Redes sociales

### 6. Chat Screen

**Layout:**
- Header con info del contacto
  - Avatar + Name
  - "Online" indicator (green dot)

- **Messages (Inverted FlatList):**
  - Scroll to bottom on mount
  - Load more al scrollear arriba
  - Message grouping por fecha

- **Input Footer:**
  - TextInput (multiline)
  - Adjuntar imagen (icon)
  - Send button

**WebSocket:**
```typescript
useEffect(() => {
  socket.emit('join', { userId });
  
  socket.on('newMessage', handleNewMessage);
  socket.on('userTyping', handleTyping);
  
  return () => {
    socket.off('newMessage');
    socket.off('userTyping');
  };
}, []);
```

**Typing indicator:**
- Debounce 1 segundo
- Mostrar "escribiendo..." en header

### 7. Profile Screen

**Header:**
- Cover image (opcional)
- Avatar (editable)
- Name + Rating

**Stats Row:**
- Publicaciones
- Vendidos
- Seguidores (si es negocio)

**Sections (ScrollView):**
- Mis publicaciones (navigate)
- Favoritos (navigate)
- Mi negocio (si tiene)
- Configuración
- Ayuda
- Cerrar sesión

### 8. Search Screen

**Header:**
- SearchBar (auto-focus)
- Filter button

**Results:**
- Tabs: Todo, Listings, Negocios, Eventos, Empleos
- FlatList por tab

**Recent searches** (si no hay query):
- Lista de búsquedas anteriores
- Click para buscar de nuevo
- Clear all

**Empty state:**
- "No encontramos resultados"
- Sugerencias

### 9. Messages Screen (Conversations)

**Lista de conversaciones:**
- ConversationItem:
  - Avatar
  - Name
  - Último mensaje (preview)
  - Time
  - Unread badge

**Swipe actions:**
- Delete
- Mute

**Search conversations** (header)

## 🔔 Push Notifications

### Setup

```typescript
// services/pushNotifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

export async function registerForPushNotifications() {
  let token;
  
  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }
    
    token = (await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    })).data;
    
    // Enviar token al backend
    await api.post('/device-tokens', { token, platform: 'expo' });
  }
  
  return token;
}

// Configurar handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});
```

### Tipos de notificación:

1. **Nuevo mensaje:**
   - Abrir chat al tocar

2. **Listing vendido:**
   - Abrir detalle del listing

3. **Nuevo seguidor:**
   - Abrir perfil del seguidor

4. **Evento próximo:**
   - Abrir detalle del evento

**Deep linking** para navegar correctamente

## 📍 Geolocalización

### Obtener ubicación actual

```typescript
// hooks/useGeolocation.ts
import * as Location from 'expo-location';

export function useGeolocation() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setError('Permiso de ubicación denegado');
        return;
      }
      
      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    })();
  }, []);
  
  return { location, error };
}
```

### Reverse geocoding

```typescript
const address = await Location.reverseGeocodeAsync({
  latitude: location.coords.latitude,
  longitude: location.coords.longitude,
});
```

## 📸 Image Picker

```typescript
// hooks/useImagePicker.ts
import * as ImagePicker from 'expo-image-picker';

export function useImagePicker() {
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      alert('Necesitamos permisos para acceder a tus fotos');
      return;
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    
    if (!result.canceled) {
      return result.assets[0];
    }
  };
  
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      alert('Necesitamos permisos para usar la cámara');
      return;
    }
    
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    
    if (!result.canceled) {
      return result.assets[0];
    }
  };
  
  return { pickImage, takePhoto };
}
```

## 💾 Persistencia Local

### AsyncStorage

```typescript
// utils/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  async setItem(key: string, value: any) {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },
  
  async getItem(key: string) {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  },
  
  async removeItem(key: string) {
    await AsyncStorage.removeItem(key);
  },
  
  async clear() {
    await AsyncStorage.clear();
  },
};
```

### Zustand Persist

```typescript
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      // ...
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
```

## 🎨 Theming

```typescript
// theme/index.ts
export const theme = {
  colors: {
    primary: '#3B82F6',
    secondary: '#8B5CF6',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    background: '#FFFFFF',
    backgroundDark: '#0F172A',
    text: '#0F172A',
    textDark: '#F1F5F9',
    border: '#E2E8F0',
    muted: '#F1F5F9',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  typography: {
    h1: { fontSize: 32, fontWeight: 'bold' },
    h2: { fontSize: 24, fontWeight: 'bold' },
    h3: { fontSize: 20, fontWeight: '600' },
    body: { fontSize: 16 },
    small: { fontSize: 14 },
    tiny: { fontSize: 12 },
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 16,
    full: 9999,
  },
};
```

## 🔄 Offline Support (Básico)

```typescript
import NetInfo from '@react-native-community/netinfo';

const unsubscribe = NetInfo.addEventListener(state => {
  if (!state.isConnected) {
    showToast('Sin conexión a internet');
  }
});
```

## 🚀 Build y Deployment

### EAS Build

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Login
eas login

# Configurar proyecto
eas build:configure

# Build para Android
eas build --platform android

# Build para iOS
eas build --platform ios

# Build para ambos
eas build --platform all
```

### Over-The-Air Updates

```bash
# Publicar update
eas update --branch production --message "Bug fixes"
```

## 📊 Analytics

```typescript
import * as Analytics from 'expo-firebase-analytics';

// Track screen
Analytics.logEvent('screen_view', {
  screen_name: 'Home',
});

// Track action
Analytics.logEvent('listing_created', {
  category: 'Vehicles',
});
```

## 🧪 Testing

```bash
npm install -D jest @testing-library/react-native
```

## 🔐 Seguridad

1. **Nunca** guardar API keys en código
2. Usar **Expo Secrets** para variables sensibles
3. **Validar** inputs en cliente
4. **HTTPS** obligatorio
5. **Certificate pinning** (opcional)

## ⚡ Optimizaciones

1. **Lazy loading** de screens
2. **Memoización** con React.memo
3. **useMemo/useCallback** estratégico
4. **FlatList** optimizado (windowSize, maxToRender)
5. **Image caching** automático
6. **Reanimated** para animaciones (60 FPS)

## 📱 Features Específicas Mobile

1. **Haptic Feedback**
```typescript
import * as Haptics from 'expo-haptics';
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
```

2. **Share**
```typescript
import * as Sharing from 'expo-sharing';
await Sharing.shareAsync(uri);
```

3. **Call/SMS**
```typescript
import { Linking } from 'react-native';
Linking.openURL(`tel:${phoneNumber}`);
Linking.openURL(`sms:${phoneNumber}`);
```

4. **Maps External**
```typescript
const scheme = Platform.select({ 
  ios: 'maps:0,0?q=', 
  android: 'geo:0,0?q=' 
});
Linking.openURL(scheme + address);
```

## 🎯 Puntos Críticos

1. **Permisos** siempre con mensajes claros
2. **Error handling** robusto
3. **Loading states** en todo
4. **Keyboard avoiding** en forms
5. **Pull to refresh** donde tenga sentido
6. **Optimistic updates** para mejor UX
7. **Deep linking** funcionando
8. **Push notifications** configuradas correctamente

---

¡Listo! Tienes todas las instrucciones detalladas para cada parte del proyecto. ¿Necesitas que profundice en algún aspecto específico?