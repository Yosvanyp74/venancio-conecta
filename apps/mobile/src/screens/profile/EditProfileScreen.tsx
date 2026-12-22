import React, { useMemo, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as ImagePicker from 'expo-image-picker';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { usersApi } from '@/api/users';
import { uploadsApi } from '@/api/uploads';
import { prepareImage } from '@/utils/prepareImage';
import { useAuthStore } from '@/store/authStore';
import NeighborhoodPicker from '@/components/common/NeighborhoodPicker';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { fullName, getInitials } from '@/utils/format';
import { useTranslation } from 'react-i18next';

const makeEditProfileSchema = (t: (key: string) => string) =>
  z.object({
    firstName: z.string().min(1, t('mobile.editProfile.validation.firstName')),
    lastName: z.string().min(1, t('mobile.editProfile.validation.lastName')),
    phone: z.string().optional(),
    bio: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    neighborhood: z.string().nullish(),
  });

type EditProfileFormData = z.infer<ReturnType<typeof makeEditProfileSchema>>;

function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const editProfileSchema = useMemo(() => makeEditProfileSchema(t), [t]);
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
      neighborhood: user?.neighborhood ?? null,
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: EditProfileFormData) => usersApi.updateProfile(data),
    onSuccess: (updatedUser) => {
      // La respuesta no trae las estadísticas del perfil: se conservan las que ya había.
      setUser({ ...user, ...updatedUser });
      Alert.alert(t('mobile.common.success'), t('mobile.editProfile.updated'));
      navigation.goBack();
    },
    onError: () => {
      Alert.alert(t('mobile.common.error'), t('mobile.editProfile.updateFailed'));
    },
  });

  const handlePickAvatar = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert(t('mobile.editProfile.permissionTitle'), t('mobile.editProfile.permissionMessage'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      // Original en JPEG (no HEIC); prepareImage la reduce y comprime una sola vez.
      quality: 1,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });

    if (result.canceled) return;

    try {
      setAvatarUploading(true);
      const formData = new FormData();
      formData.append('file', (await prepareImage(result.assets[0])) as any);
      const { url } = await uploadsApi.uploadImage(formData, 'profiles');
      const { avatar } = await usersApi.updateAvatar(url);
      if (user) setUser({ ...user, avatar });
    } catch {
      Alert.alert(t('mobile.common.error'), t('mobile.editProfile.uploadFailed'));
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
            value={value ?? ''}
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
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('mobile.editProfile.title')}</Text>
        <TouchableOpacity
          onPress={() => { void handleSubmit(onSubmit)(); }}
          style={styles.headerButton}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.saveText}>{t('mobile.editProfile.save')}</Text>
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
          <Text style={styles.changePhotoText}>{t('mobile.editProfile.changePhoto')}</Text>
        </TouchableOpacity>

        {/* Fields */}
        {renderField('firstName', t('mobile.editProfile.firstName'))}
        {renderField('lastName', t('mobile.editProfile.lastName'))}
        {renderField('phone', t('mobile.editProfile.phone'), { keyboardType: 'phone-pad' })}
        {renderField('bio', t('mobile.editProfile.bio'), { multiline: true })}
        {renderField('city', t('mobile.editProfile.city'))}
        {renderField('state', t('mobile.editProfile.state'))}
        <Controller
          control={control}
          name="neighborhood"
          render={({ field: { onChange, value } }) => (
            <NeighborhoodPicker variant="field" label={t('mobile.neighborhood.yours')} value={value} onChange={(n) => onChange(n ?? null)} />
          )}
        />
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
