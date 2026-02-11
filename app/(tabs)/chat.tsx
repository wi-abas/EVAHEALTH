import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { fetchMessages, insertUserMessage, sendChatToEva } from '@/lib/chat-service';
import { fetchUserProfile } from '@/lib/user-service';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

const fallbackWelcome: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm Eva. Ask me anything about your sleep, cycle, or mood patterns, and I'll help you spot trends.",
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([fallbackWelcome]);
  const [input, setInput] = useState('');
  const [userName, setUserName] = useState('Anna');
  const [userId] = useState('current-user-id');

  useEffect(() => {
    const loadProfile = async () => {
      const profile = await fetchUserProfile(userId);
      if (profile?.full_name) {
        setUserName(profile.full_name.split(' ')[0] ?? profile.full_name);
      }
    };

    const loadMessages = async () => {
      const data = await fetchMessages(userId);
      if (data.length) {
        setMessages(
          data.map((item) => ({
            id: item.id,
            role: item.role,
            content: item.content,
          }))
        );
      }
    };

    loadProfile();
    loadMessages();
  }, [userId]);

  const handleSend = async () => {
    if (!input.trim()) {
      return;
    }

    const content = input.trim();
    setInput('');

    const optimistic: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content,
    };

    setMessages((prev) => [...prev, optimistic]);
    await insertUserMessage(userId, content);

    const response = await sendChatToEva(userId, content);
    const replyText =
      response?.reply ??
      `Thanks ${userName}! I'm ready to help. When we connect to the LLM, I'll respond with personalized guidance.`;

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        content: replyText,
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Text style={styles.title}>Chat with Eva</Text>
          <Text style={styles.subtitle}>Your private health assistant</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageBubble,
                message.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}>
              <Text
                style={[
                  styles.messageText,
                  message.role === 'user' ? styles.userText : styles.assistantText,
                ]}>
                {message.content}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Type a message"
            placeholderTextColor="#9B95A9"
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F0',
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: '#2B2633',
  },
  subtitle: {
    fontSize: 13,
    color: '#8C859B',
    marginTop: 4,
  },
  messages: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 12,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(74, 59, 107, 0.1)',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#4A3B6B',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  assistantText: {
    color: '#2B2633',
  },
  userText: {
    color: '#FFFFFF',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    backgroundColor: '#F5F5F0',
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 59, 107, 0.1)',
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2B2633',
  },
  sendButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#4A3B6B',
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
