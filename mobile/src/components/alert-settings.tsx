import { Link } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Chip } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { ALERT_TYPES, type AlertWho, useAlerts } from '@/hooks/alerts';
import { useFavorites } from '@/hooks/favorites';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORY_META, CATEGORY_ORDER } from '@/shared/meta';

/** 설정 > 알림 — 전체 켜기·끄기, 그 아래 새 공고·전형 일정·필기 후기(기관 고르기)·매거진 */
export function AlertSettings() {
  const alerts = useAlerts();
  const { favorites } = useFavorites();
  const [busy, setBusy] = useState(false);
  const { prefs, permission, update } = alerts;
  const on = prefs.enabled && permission === 'granted';

  if (permission === 'unsupported') {
    return (
      <ThemedView type="canvasSoft" style={[styles.card, styles.pad]}>
        <ThemedText type="small">알림은 휴대폰 앱에서 쓸 수 있어요.</ThemedText>
      </ThemedView>
    );
  }

  const toggle = async (next: boolean) => {
    if (!next) return alerts.disable();
    const p = await alerts.enable();
    if (p === 'denied') {
      Alert.alert('알림이 꺼져 있어요', '휴대폰 설정에서 금콩 알림을 허용해 주세요.', [
        { text: '닫기', style: 'cancel' },
        { text: '설정 열기', onPress: () => Linking.openSettings() },
      ]);
    }
  };

  const test = async () => {
    setBusy(true);
    try {
      Alert.alert('테스트 알림', await alerts.sendTest());
    } catch (e) {
      Alert.alert('보내지 못했어요', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const { posting, schedule, reviews, magazine } = prefs;
  const typeOn = (types: string[]) => types.every((t) => schedule.types.includes(t as never));
  const flipType = (types: (typeof ALERT_TYPES)[number]['types']) =>
    update({
      schedule: {
        ...schedule,
        types: typeOn(types) ? schedule.types.filter((t) => !types.includes(t)) : [...schedule.types, ...types],
      },
    });

  return (
    <View style={styles.cards}>
      <ThemedView type="canvasSoft" style={styles.card}>
        <ToggleRow title="알림 받기" desc="고른 소식만, 고른 기관만 알려 드려요" value={on} onChange={toggle} strong />
        {on && (
          <View style={styles.links}>
            <Link href="/companies" asChild>
              <Pressable hitSlop={8}>
                <ThemedText type="label" themeColor="primaryText">
                  {`관심 기관 ${favorites.size}곳 고르기 ›`}
                </ThemedText>
              </Pressable>
            </Link>
            <Pressable onPress={test} disabled={busy} hitSlop={8}>
              <ThemedText type="label" themeColor="primaryText">
                {busy ? '보내는 중…' : '테스트 알림'}
              </ThemedText>
            </Pressable>
          </View>
        )}
        {alerts.error && prefs.enabled ? (
          <ThemedText type="caption" themeColor="ruby" style={styles.error}>
            {alerts.error}
          </ThemedText>
        ) : null}
      </ThemedView>

      {on && (
        <>
          <Topic
            title="새 공고"
            desc="금콩에 새 채용 공고가 올라오면"
            value={posting.on}
            onChange={(v) => update({ posting: { ...posting, on: v } })}>
            <WhoPicker who={posting.who} onChange={(who) => update({ posting: { ...posting, who } })} />
          </Topic>

          <Topic
            title="전형 일정"
            desc="서류 마감·필기·면접·발표를 잊지 않게"
            value={schedule.on}
            onChange={(v) => update({ schedule: { ...schedule, on: v } })}>
            <WhoPicker who={schedule.who} onChange={(who) => update({ schedule: { ...schedule, who } })} />
            <Field label="언제 받을까요?">
              <Chip onCard label="전날 오전 9시대" active={schedule.d1} onPress={() => update({ schedule: { ...schedule, d1: !schedule.d1 } })} />
              <Chip onCard label="당일 오전 8시대" active={schedule.d0} onPress={() => update({ schedule: { ...schedule, d0: !schedule.d0 } })} />
            </Field>
            <Field label="어떤 일정을 받을까요?">
              {ALERT_TYPES.map((t) => (
                <Chip onCard key={t.label} label={t.label} active={typeOn(t.types)} onPress={() => flipType(t.types)} />
              ))}
            </Field>
          </Topic>

          <Topic
            title="필기 후기"
            desc="필기 당일 오후 3시대에 후기를 남겨 달라고 한 번"
            value={reviews.on}
            onChange={(v) => update({ reviews: { ...reviews, on: v } })}>
            <WhoPicker who={reviews.who} onChange={(who) => update({ reviews: { ...reviews, who } })} />
          </Topic>

          <ThemedView type="canvasSoft" style={styles.card}>
            <ThemedText type="heading" style={styles.cardTitle}>
              데일리 매거진
            </ThemedText>
            <ToggleRow
              title="아침 금콩 브리핑"
              desc="매일 아침 7시대"
              value={magazine.morning}
              onChange={(morning) => update({ magazine: { ...magazine, morning } })}
            />
            <Line />
            <ToggleRow
              title="점심 3문제"
              desc="매일 낮 1시대"
              value={magazine.noon}
              onChange={(noon) => update({ magazine: { ...magazine, noon } })}
            />
            <Line />
            <ToggleRow
              title="매거진 새 글"
              desc="한 주 몰아보기·금융 블로그가 올라오면"
              value={magazine.articles}
              onChange={(articles) => update({ magazine: { ...magazine, articles } })}
            />
          </ThemedView>
        </>
      )}
    </View>
  );
}

/** 알림 종류 하나 — 켜면 아래에 고르는 칸이 펼쳐져요 */
function Topic({ title, desc, value, onChange, children }: ToggleProps & { children: ReactNode }) {
  return (
    <ThemedView type="canvasSoft" style={styles.card}>
      <ToggleRow title={title} desc={desc} value={value} onChange={onChange} strong />
      {value && (
        <>
          <Line />
          <View style={styles.fields}>{children}</View>
        </>
      )}
    </ThemedView>
  );
}

/** 받을 기관 — '전체'를 고르면 나머지는 쉬고, 관심 기관과 기관 종류는 여러 개 함께 */
function WhoPicker({ who, onChange }: { who: AlertWho; onChange: (w: AlertWho) => void }) {
  const { favorites } = useFavorites();
  const base: AlertWho = who.all ? { all: false, fav: false, cats: [] } : who;
  const nobody = !who.all && !who.cats.length && (!who.fav || favorites.size === 0);

  return (
    <Field label="어느 기관 소식을 받을까요?">
      <Chip onCard label="전체 기관" active={who.all} onPress={() => onChange({ ...who, all: !who.all })} />
      <Chip onCard label={`★ 관심 기관 ${favorites.size}`} active={base.fav} onPress={() => onChange({ ...base, fav: !base.fav })} />
      {CATEGORY_ORDER.map((cat) => {
        const picked = base.cats.includes(cat);
        return (
          <Chip
            onCard
            key={cat}
            label={CATEGORY_META[cat].label}
            active={picked}
            onPress={() => onChange({ ...base, cats: picked ? base.cats.filter((x) => x !== cat) : [...base.cats, cat] })}
          />
        );
      })}
      {nobody && (
        <ThemedText type="caption" themeColor="ruby" style={styles.hint}>
          {who.fav
            ? '아직 고른 관심 기관이 없어요. 기관 이름 옆 ☆를 누르거나 기관 종류를 골라 주세요.'
            : '받을 기관을 하나 이상 골라 주세요.'}
        </ThemedText>
      )}
    </Field>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="caption">{label}</ThemedText>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

type ToggleProps = { title: string; desc: string; value: boolean; onChange: (v: boolean) => void };

function ToggleRow({ title, desc, value, onChange, strong = false }: ToggleProps & { strong?: boolean }) {
  const c = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <ThemedText type={strong ? 'heading' : 'default'}>{title}</ThemedText>
        <ThemedText type="caption">{desc}</ThemedText>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary }} accessibilityLabel={title} />
    </View>
  );
}

function Line() {
  const c = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.hairline }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cards: { gap: Spacing.three },
  card: { borderRadius: Radius.lg, paddingHorizontal: Spacing.four, paddingVertical: Spacing.one },
  cardTitle: { paddingTop: Spacing.three },
  pad: { paddingVertical: Spacing.four },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  links: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: Spacing.three },
  fields: { gap: Spacing.four, paddingVertical: Spacing.three },
  field: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  hint: { width: '100%' },
  error: { paddingBottom: Spacing.three },
});
