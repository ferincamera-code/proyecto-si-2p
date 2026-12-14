// P23 · Asistente de la clienta (HU-21). With Supabase the app sends ONLY the question: the Edge Function
// checks the session, decides the mode by the profile and builds the customer's context in the database.
// The app builds the same context (from what this customer can already see) only to answer by rules in
// demo mode, without connection or when the AI fails; that context is never sent.
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  answerCustomerByRules,
  buildCustomerContext,
  CUSTOMER_SUGGESTED_QUESTIONS,
  isNoInfoAnswer,
  MAX_CUSTOMER_QUESTION_CHARS,
} from '../core/customerAssistant.js';
import { DEFAULT_SETTINGS } from '../core/catalog.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Badge, Chip, Row, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';
import { useMounted } from '../ui/useLoad.js';
import { ContactButton } from './shared.js';

const CHAT_KEY = 'customer-assistant-chat';

function Bubble({ m }) {
  if (m.role === 'me') return <View style={[styles.bubble, styles.me]}><Txt style={{ color: '#fff' }}>{m.text}</Txt></View>;
  if (m.role === 'system') return <View style={[styles.bubble, styles.system]} accessibilityLiveRegion="polite"><Txt small>{m.text}</Txt></View>;
  return (
    <View style={[styles.bubble, styles.bot]} testID="customer-bot-answer">
      <Txt>{m.text}</Txt>
      <View style={{ marginTop: 6 }}>
        {m.ai ? <Badge kind="ai">Generado por IA</Badge> : <Badge kind="rules">{m.note || 'Respuesta calculada sin IA'}</Badge>}
      </View>
      {m.unknown ? <ContactButton hint={false} testID="contact-from-answer" /> : null}
    </View>
  );
}

export default function CustomerAssistantScreen({ ctx }) {
  const { api, state } = ctx;
  const mounted = useMounted();
  const [messages, setMessages] = useState(() => sessionStore.get(CHAT_KEY, []));
  const [used, setUsed] = useState(0);
  const [limit, setLimit] = useState(DEFAULT_SETTINGS.customerAiDailyLimit);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const scroll = useRef(null);
  const usedRef = useRef(0);
  const limitRef = useRef(DEFAULT_SETTINGS.customerAiDailyLimit);

  useEffect(() => {
    api.getAiUsageToday().then((n) => {
      usedRef.current = n;
      if (mounted.current) setUsed(n);
    }).catch(() => {});
    api.getStoreInfo().then((info) => {
      if (info?.customerAiDailyLimit) {
        limitRef.current = info.customerAiDailyLimit;
        if (mounted.current) setLimit(info.customerAiDailyLimit);
      }
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const push = (list, m) => {
    const next = [...list, m].slice(-30);
    sessionStore.set(CHAT_KEY, next);
    return next;
  };

  /** Context for the answers by rules: only what this customer already sees in the app. */
  async function localContext() {
    const [catalog, storeInfo, orders] = await Promise.all([api.getCatalog(), api.getStoreInfo(), api.listMyOrders()]);
    return buildCustomerContext({ catalog, storeInfo, orders, customerId: state.user?.id });
  }

  async function ask(text) {
    const q = String(text || '').trim().slice(0, MAX_CUSTOMER_QUESTION_CHARS);
    if (!q || busy) return;
    setBusy(true);
    let list = push(messages, { role: 'me', text: q });
    setMessages(list);
    const finish = (m) => {
      list = push(list, m);
      if (!mounted.current) return;
      setMessages(list);
      setUsed(usedRef.current);
      setBusy(false);
    };
    if (usedRef.current >= limitRef.current) {
      finish({ role: 'system', text: 'Llegaste al límite de consultas de hoy' }); // HU-21 C7
      return;
    }
    try {
      const answer = await api.askCustomerAssistant(q);
      usedRef.current += 1;
      finish({ role: 'bot', text: answer.text, ai: true, unknown: Boolean(answer.unknown) || isNoInfoAnswer(answer.text) });
    } catch (e) {
      if (e.code === 'ai_limit') {
        usedRef.current = limitRef.current;
        finish({ role: 'system', text: 'Llegaste al límite de consultas de hoy' });
        return;
      }
      if (e.code === 'forbidden' || e.code === 'auth') {
        finish({ role: 'system', text: await ctx.handleError(e) });
        return;
      }
      // HU-21 C8: AI unavailable, timeout, offline or demo → rules with the customer's own data.
      let context;
      try {
        context = await localContext();
      } catch (loadError) {
        finish({ role: 'system', text: await ctx.handleError(loadError) });
        return;
      }
      const note =
        e.code === 'offline'
          ? 'Sin conexión: respuesta calculada sin IA'
          : e.demo
            ? 'Modo demostración: respuesta calculada sin IA'
            : 'El asistente no está disponible; respuesta calculada sin IA';
      if (e.code !== 'offline') usedRef.current += 1;
      const answer = answerCustomerByRules(q, context);
      finish({ role: 'bot', text: answer.text, ai: false, note, unknown: Boolean(answer.unknown) });
    }
  }

  return (
    <View style={{ flex: 1 }} testID="screen-customer-assistant">
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 14 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd?.({ animated: true })}
      >
        <Row style={{ marginBottom: 8 }} gap={8}>
          <Txt muted small style={{ flex: 1 }}>Pregunta por prendas, tallas, precios, cómo pagar, envíos o tus pedidos.</Txt>
          <Badge>{`${Math.min(used, limit)}/${limit} hoy`}</Badge>
        </Row>
        {api.mode === 'demo' ? (
          <AlertBox kind="warn">Modo demostración: sin conexión a Gemini, las respuestas se calculan por reglas con los datos de la app.</AlertBox>
        ) : null}
        <View style={styles.suggestions}>
          {CUSTOMER_SUGGESTED_QUESTIONS.map((q) => (
            <Chip key={q} label={q} onPress={() => ask(q)} testID="customer-suggestion" />
          ))}
        </View>
        {!messages.length ? <Txt muted small center style={{ marginTop: 10 }}>Toca una pregunta sugerida o escribe la tuya.</Txt> : null}
        {messages.map((m, i) => (
          <Bubble key={i} m={m} />
        ))}
        {busy ? <View style={[styles.bubble, styles.bot]} accessibilityState={{ busy: true }}><Txt muted>Pensando…</Txt></View> : null}
        <ContactButton />
      </ScrollView>
      <View style={styles.inputRow}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Escribe tu pregunta…"
          placeholderTextColor="#9a8f95"
          maxLength={MAX_CUSTOMER_QUESTION_CHARS}
          style={styles.input}
          accessibilityLabel="Escribe tu pregunta"
          onSubmitEditing={() => {
            ask(question);
            setQuestion('');
          }}
          returnKeyType="send"
          testID="customer-question"
        />
        <Pressable
          onPress={() => {
            ask(question);
            setQuestion('');
          }}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={styles.send}
          testID="customer-ask"
        >
          <Txt style={{ color: '#fff', fontWeight: '700' }}>➤</Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 6 },
  bubble: { borderRadius: 14, padding: 10, marginVertical: 4, maxWidth: '88%' },
  me: { alignSelf: 'flex-end', backgroundColor: colors.brand },
  bot: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  system: { alignSelf: 'center', backgroundColor: colors.warnSoft },
  inputRow: { flexDirection: 'row', gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
  input: { flex: 1, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: colors.ink },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
});
