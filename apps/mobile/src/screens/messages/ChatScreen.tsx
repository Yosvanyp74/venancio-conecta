import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RouteProp } from '@react-navigation/native';

import { messagesApi } from '@/api/messages';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { formatRelativeDate, getInitials } from '@/utils/format';
import { MessageType } from '@/types';
import type { Message, MessagesStackParamList } from '@/types';

type ChatRouteProp = RouteProp<MessagesStackParamList, 'Chat'>;
type ChatNavigationProp = StackNavigationProp<MessagesStackParamList, 'Chat'>;

function ChatScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const navigation = useNavigation<ChatNavigationProp>();
  const route = useRoute<ChatRouteProp>();
  const { userId, userName, userAvatar } = route.params;
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const {
    data: messages,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['conversation', userId],
    queryFn: () => messagesApi.getConversation(userId),
  });

  useEffect(() => {
    return () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };
  }, [userId, queryClient]);

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      messagesApi.send({ receiverId: userId, content, type: MessageType.TEXT }),
    onMutate: async (content: string) => {
      await queryClient.cancelQueries({ queryKey: ['conversation', userId] });

      const previous = queryClient.getQueryData<Message[]>(['conversation', userId]);

      const optimisticMessage: Message = {
        id: `temp-${Date.now()}`,
        senderId: user!.id,
        receiverId: userId,
        type: MessageType.TEXT,
        content,
        isRead: false,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<Message[]>(['conversation', userId], (old) => [
        optimisticMessage,
        ...(old ?? []),
      ]);

      return { previous };
    },
    onError: (_err, content, context) => {
      Alert.alert(t('mobile.common.error'), t('mobile.messages.sendFailed'));
      setText((current) => current || content);
      if (context?.previous) {
        queryClient.setQueryData(['conversation', userId], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['conversation', userId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    sendMutation.mutate(trimmed);
  }, [text, sendMutation]);

  const renderAvatar = () => {
    if (userAvatar) {
      return <Image source={{ uri: userAvatar }} style={styles.headerAvatar} />;
    }
    return (
      <View style={[styles.headerAvatar, styles.initialsCircle]}>
        <Text style={styles.initialsText}>{getInitials(userName.split(' ')[0] ?? '', userName.split(' ').slice(1).join(' ') ?? '')}</Text>
      </View>
    );
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwn = item.senderId === user?.id;

    return (
      <View style={[styles.bubbleRow, isOwn ? styles.ownRow : styles.otherRow]}>
        <View style={[styles.bubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
          <Text style={[styles.bubbleText, isOwn ? styles.ownBubbleText : styles.otherBubbleText]}>
            {item.content}
          </Text>
          <Text style={[styles.bubbleTime, isOwn ? styles.ownBubbleTime : styles.otherBubbleTime]}>
            {formatRelativeDate(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{t('mobile.messages.chatEmpty')}</Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        {renderAvatar()}
        <Text style={styles.headerName} numberOfLines={1}>
          {userName}
        </Text>
      </View>

      {/* Messages */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          ListEmptyComponent={renderEmpty}
          inverted
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={text}
          onChangeText={setText}
          placeholder={t('mobile.messages.inputPlaceholder')}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
        />
        <TouchableOpacity
          style={[styles.sendButton, !text.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || sendMutation.isPending}
        >
          <Ionicons
            name="send"
            size={22}
            color={text.trim() ? colors.white : colors.textMuted}
          />
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  backButton: {
    marginRight: spacing.sm,
    padding: spacing.xs,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: spacing.sm,
  },
  initialsCircle: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  headerName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesList: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bubbleRow: {
    marginVertical: 3,
    flexDirection: 'row',
  },
  ownRow: {
    justifyContent: 'flex-end',
  },
  otherRow: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  ownBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: colors.borderLight,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    ...typography.body,
    lineHeight: 20,
  },
  ownBubbleText: {
    color: colors.white,
  },
  otherBubbleText: {
    color: colors.text,
  },
  bubbleTime: {
    ...typography.caption,
    fontSize: 10,
    marginTop: 4,
  },
  ownBubbleTime: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'right',
  },
  otherBubbleTime: {
    color: colors.textMuted,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    transform: [{ scaleY: -1 }],
  },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  textInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
    marginRight: spacing.sm,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.borderLight,
  },
});

export default ChatScreen;
