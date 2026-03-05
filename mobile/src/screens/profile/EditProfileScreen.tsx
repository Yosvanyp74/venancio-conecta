import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as ImagePicker from 'expo-image-picker';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { usersApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { fullName, getInitials } from '@/utils/format';

const editProfileSchema = z.object({
  firstName: z.string().min(1, 'El nombre es obligatorio'),
  lastName: z.string().min(1, 'El apellido es obligatorio'),
  phone: z.string().optional(),
  bio: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
});

type EditProfileFormData = z.infer<typeof editProfileSchema>;

function EditProfileScreen() {
  const navigation = useNavigation();
  const { user, setUser } = useAuthStore();
  const [avatarUploading, setAvatarUploading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditProfileFormData>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phone: user?.phone ?? '',
      bio: user?.bio ?? '',
      city: user?.city ?? '',
      state: user?.state ?? '',
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: EditProfileFormData) => usersApi.updateProfile(data),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      Alert.alert('Éxito', 'Perfil actualizado correctamente');
      navigation.goBack();
    },
    onError: () => {
      Alert.alert('Error', 'No se pudo actualizar el perfil. Intenta de nuevo.');
    },
  });

  const handlePickAvatar = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la galería para cambiar tu foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    const formData = new FormData();
    formData.append('avatar', {
      uri: asset.uri,
      type: 'image/jpeg',
      name: 'avatar.jpg',
    } as any);

    try {
      setAvatarUploading(true);
      const updatedUser = await usersApi.updateAvatar(formData);
      setUser(updatedUser);
    } catch {
      Alert.alert('Error', 'No se pudo subir la imagen.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const onSubmit = (data: EditProfileFormData) => {
    updateMutation.mutate(data);
  };

  const name = user ? fullName(user.firstName, user.lastName) : '';

  const renderField = (
    fieldName: keyof EditProfileFormData,
    label: string,
    options?: { multiline?: boolean; keyboardType?: 'default' | 'phone-pad' },
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <Controller
        control={control}
        name={fieldName}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[
              styles.input,
              options?.multiline && styles.multilineInput,
              errors[fieldName] && styles.inputError,
            ]}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={label}
            placeholderTextColor={colors.textMuted}
            multiline={options?.multiline}
            numberOfLines={options?.multiline ? 4 : 1}
            keyboardType={options?.keyboardType ?? 'default'}
          />
        )}
      />
      {errors[fieldName] && (
        <Text style={styles.errorText}>{errors[fieldName]?.message}</Text>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Editar perfil</Text>
        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          style={styles.headerButton}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.saveText}>Guardar</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar Picker */}
        <TouchableOpacity
          style={styles.avatarPicker}
          onPress={handlePickAvatar}
          disabled={avatarUploading}
          activeOpacity={0.7}
        >
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.initialsCircle]}>
              <Text style={styles.initialsText}>{getInitials(user?.firstName ?? '', user?.lastName ?? '')}</Text>
            </View>
          )}
          <View style={styles.cameraOverlay}>
            {avatarUploading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="camera" size={18} color={colors.white} />
            )}
          </View>
          <Text style={styles.changePhotoText}>Cambiar foto</Text>
        </TouchableOpacity>

        {/* Fields */}
        {renderField('firstName', 'Nombre')}
        {renderField('lastName', 'Apellido')}
        {renderField('phone', 'Teléfono', { keyboardType: 'phone-pad' })}
        {renderField('bio', 'Biografía', { multiline: true })}
        {renderField('city', 'Ciudad')}
        {renderField('state', 'Estado')}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  headerButton: {
    padding: spacing.xs,
    minWidth: 60,
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  saveText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
  avatarPicker: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  initialsCircle: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    ...typography.h1,
    color: colors.white,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 70,
    right: '35%',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  changePhotoText: {
    ...typography.caption,
    color: colors.primary,
    marginTop: spacing.sm,
  },
  fieldContainer: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: 4,
  },
});

export default EditProfileScreen;
