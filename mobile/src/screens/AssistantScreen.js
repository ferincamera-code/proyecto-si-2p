// P12 · Asistente IA (HU-14). Pre-computed context → Gemini through the Edge Function; if the AI fails
// or takes more than 15 s, the answer is calculated by rules and labeled as such.
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { answerByRules, buildContext, MAX_QUESTION_CHARS, SUGGESTED_QUESTIONS } from '../core/insights.js';
import { periodStart } from '../core/sales.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Badge, Chip, Row, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';
import { useMounted } from '../ui/useLoad.js';

const CHAT_KEY = 'assistant-chat';

function Bubble({ m }) {
  if (m.role === 'me') return <View style={[styles.bubble, styles.me]}><Txt style={{ color: '#fff' }}>{m.text}</Txt></View>;
  if (m.role === 'system') return <View style={[styles.bubble, styles.system]} accessibilityLiveRegion="polite"><Txt small>{m.text}</Txt></View>;
  return (
    <View style={[styles.bubble, styles.bot]} testID="bot-answer">
      <Txt>{m.text}</Txt>
      <View style={{ marginTop: 6 }}>
        {m.ai ? <Badge kind="ai">Generado por IA</Badge> : <Badge kind="rules">{m.note || 'Respuesta calculada sin IA'}</Badge>}
      </View>
    </View>
  );
}

export default function AssistantScreen({ ctx }) {
  const { api, state } = ctx;
  const limit = state.settings.aiDailyLimit;
  const mounted = useMounted();
  const [messages, setMessages] = useState(() => sessionStore.get(CHAT_KEY, []));
  const [used, setUsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const scroll = useRef(null);
  const usedRef = useRef(0);

  useEffect(() => {
    api.getAiUsageToday().then((n) => {
      usedRef.current = n;
      if (mounted.current) setUsed(n);
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const push = (list, m) => {
    const next = [...list, m].slice(-30);
    sessionStore.set(CHAT_KEY, next);
    return next;
  };

  async function ask(text) {
    const q = String(text || '').trim().slice(0, MAX_QUESTION_CHARS);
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

    let context;
    try {
      const [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart('last30') })]);
      context = buildContext({ products, sales, threshold: state.settings.lowStockThreshold });
    } catch (e) {
      finish({ role: 'system', text: await ctx.handleError(e) });
      return;
    }
    if (usedRef.current >= limit) {
      finish({ role: 'system', text: 'Llegaste al límite de consultas de hoy' }); // HU-14 C6
      return;
    }
    try {
      const answer = await api.askAssistant(q, context);
      usedRef.current += 1;
      finish({ role: 'bot', text: answer.text, ai: true });
    } catch (e) {
      if (e.code === 'ai_limit') {
        usedRef.current = limit;
        finish({ role: 'system', text: 'Llegaste al límite de consultas de hoy' });
      } else if (e.code === 'forbidden' || e.code === 'auth') {
        finish({ role: 'system', text: await ctx.handleError(e) });
      } else {
        // HU-14 C4: AI unavailable, timeout or offline → rules with the same context.
        const note =
          e.code === 'offline'
            ? 'Sin conexión: respuesta calculada sin IA'
            : e.demo
              ? 'Modo demostración: respuesta calculada sin IA'
              : 'El asistente no está disponible; respuesta calculada sin IA';
        if (e.code !== 'offline') usedRef.current += 1;
        finish({ role: 'bot', text: answerByRules(q, context).text, ai: false, note });
      }
    }
  }

  return (
    <View style={{ flex: 1 }} testID="screen-assistant">
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 14 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd?.({ animated: true })}
      >
        <Row style={{ marginBottom: 8 }} gap={8}>
          <Txt muted small style={{ flex: 1 }}>Pregunta por stock y ventas. No tengo datos de clientas.</Txt>
          <Badge>{`${Math.min(used, limit)}/${limit} hoy`}</Badge>
        </Row>
        {api.mode === 'demo' ? (
          <AlertBox kind="warn">Modo demostración: sin conexión a Gemini, las respuestas se calculan por reglas con los mismos datos.</AlertBox>
        ) : null}
        <View style={styles.suggestions}>
          {SUGGESTED_QUESTIONS.map((q) => (
            <Chip key={q} label={q} onPress={() => ask(q)} testID="suggestion" />
          ))}
        </View>
        {!messages.length ? <Txt muted small center style={{ marginTop: 10 }}>Toca una pregunta sugerida o escribe la tuya.</Txt> : null}
        {messages.map((m, i) => (
          <Bubble key={i} m={m} />
        ))}
        {busy ? <View style={[styles.bubble, styles.bot]} accessibilityState={{ busy: true }}><Txt muted>Pensando…</Txt></View> : null}
      </ScrollView>
      <View style={styles.inputRow}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Escribe tu pregunta…"
          placeholderTextColor="#9a8f95"
          maxLength={MAX_QUESTION_CHARS}
          style={styles.input}
          accessibilityLabel="Escribe tu pregunta"
          onSubmitEditing={() => {
            ask(question);
            setQuestion('');
          }}
          returnKeyType="send"
          testID="question"
        />
        <Pressable
          onPress={() => {
            ask(question);
            setQuestion('');
          }}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={styles.send}
          testID="ask"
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
