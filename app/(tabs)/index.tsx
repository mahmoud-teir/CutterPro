/**
 * Home Dashboard — CutterPro main screen
 * Live stats from database, connection manager integration.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Dimensions, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Plus, FolderOpen, Scissors, Bluetooth, BluetoothOff,
  ChevronRight, FileText, Layers, Clock, TrendingUp, Star,
  Activity, Wifi, Radio, Zap,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../src/constants/theme';
import { useConnectionStore } from '../../src/store/connectionStore';
import { useDesignStore } from '../../src/store/designStore';
import { getJobStats, getRecentJobs, initDatabase } from '../../src/services/database';
import { formatTime } from '../../src/services/cuttingEngine';

const SW = Dimensions.get('window').width;

export default function HomeScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, device } = useConnectionStore();
  const { objects } = useDesignStore();
  const isConn = status === 'connected';
  const objCount = Object.keys(objects).length;

  const [stats, setStats] = useState({ total: 0, completed: 0, failed: 0, totalCutTime: 0 });
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      await initDatabase();
      const [jobStats, recent] = await Promise.all([
        getJobStats(),
        getRecentJobs(5),
      ]);
      setStats(jobStats);
      setRecentJobs(recent);
    } catch {
      // Database not available (web), use defaults
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const getConnIcon = () => {
    if (!isConn) return BluetoothOff;
    if (device?.type === 'wifi') return Wifi;
    if (device?.type === 'ble') return Radio;
    return Bluetooth;
  };
  const ConnIcon = getConnIcon();

  return (
    <ScrollView
      style={[s.root, { backgroundColor: c.background }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
    >
      {/* Header */}
      <View style={s.header}>
        <Text style={[s.greet, { color: c.textSecondary, fontFamily: Typography.fonts.bodyMedium }]}>Welcome back</Text>
        <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.heading }]}>CutterPro</Text>
      </View>

      {/* Connection Card */}
      <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/connect')}>
        <LinearGradient colors={isConn ? c.gradientSuccess : c.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.connCard}>
          <View style={s.connRow}>
            <View style={s.connIcon}><ConnIcon size={24} color="#FFF" /></View>
            <View style={s.connInfo}>
              <Text style={s.connTitle}>{isConn ? 'Connected' : 'No Plotter Connected'}</Text>
              <Text style={s.connSub}>{isConn ? `${device?.name} · ${device?.type?.toUpperCase()}` : 'Tap to scan for devices'}</Text>
            </View>
            <ChevronRight size={20} color="rgba(255,255,255,0.7)" />
          </View>
          {isConn && (
            <View style={s.connStatusRow}>
              <View style={s.connDot} />
              <Text style={s.connStatusTxt}>Ready to cut</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>

      {/* Quick Actions */}
      <Text style={[s.secTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>Quick Actions</Text>
      <View style={s.grid}>
        {[
          { label: 'New Design', desc: 'Start from scratch', icon: Plus, bg: c.primaryMuted, bc: c.primary, ic: c.primary, onPress: () => router.push('/(tabs)/design') },
          { label: 'Import File', desc: 'PLT, SVG, TPL', icon: FolderOpen, bg: c.accentMuted, bc: c.accent, ic: c.accent, onPress: () => router.push('/(tabs)/design') },
          { label: 'Quick Cut', desc: objCount > 0 ? `${objCount} objects` : 'From last design', icon: Scissors, bg: c.successMuted, bc: c.success, ic: c.success, onPress: () => router.push('/cut-preview') },
          { label: 'Templates', desc: 'Browse library', icon: Star, bg: c.warningMuted, bc: c.warning, ic: c.warning, onPress: () => router.push('/(tabs)/library') },
        ].map((a, i) => (
          <TouchableOpacity key={i} style={[s.actCard, { backgroundColor: a.bg, borderColor: a.bc }]} activeOpacity={0.7} onPress={a.onPress}>
            <View style={[s.actIcon, { backgroundColor: a.bc }]}><a.icon size={22} color="#FFF" /></View>
            <Text style={[s.actLabel, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>{a.label}</Text>
            <Text style={[s.actDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>{a.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Current Design */}
      {objCount > 0 && (
        <>
          <View style={s.secRow}>
            <Text style={[s.secTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold, marginBottom: 0 }]}>Current Design</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/design')}>
              <Text style={[s.seeAll, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>Edit →</Text>
            </TouchableOpacity>
          </View>
          <View style={[s.designCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={s.designRow}>
              <View style={[s.designIcon, { backgroundColor: c.primaryMuted }]}>
                <Layers size={20} color={c.primary} />
              </View>
              <View style={s.designInfo}>
                <Text style={[s.designName, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>Untitled Design</Text>
                <Text style={[s.designMeta, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>{objCount} objects</Text>
              </View>
              <TouchableOpacity
                style={[s.cutSmallBtn, { backgroundColor: c.success }]}
                onPress={() => router.push('/cut-preview')}
              >
                <Scissors size={14} color="#FFF" />
                <Text style={[s.cutSmallTxt, { fontFamily: Typography.fonts.bodySemibold }]}>Cut</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* Recent Jobs */}
      {recentJobs.length > 0 ? (
        <>
          <View style={s.secRow}>
            <Text style={[s.secTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold, marginBottom: 0 }]}>Recent Jobs</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/jobs')}>
              <Text style={[s.seeAll, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {recentJobs.slice(0, 3).map((job, i) => (
            <View key={job.id || i} style={[s.jobItem, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={[s.jobDot, { backgroundColor: job.status === 'completed' ? c.success : job.status === 'failed' ? c.danger : c.warning }]} />
              <View style={s.jobInfo}>
                <Text style={[s.jobName, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]} numberOfLines={1}>{job.name}</Text>
                <Text style={[s.jobMeta, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                  {job.status} · {new Date(job.created_at).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))}
        </>
      ) : (
        <>
          <View style={s.secRow}>
            <Text style={[s.secTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold, marginBottom: 0 }]}>Recent Designs</Text>
            <Text style={[s.seeAll, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>See All</Text>
          </View>
          <View style={[s.empty, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[s.emptyIcon, { backgroundColor: c.primaryMuted }]}><FileText size={32} color={c.primary} strokeWidth={1.5} /></View>
            <Text style={[s.emptyTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>No designs yet</Text>
            <Text style={[s.emptyDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Create your first design or import a file</Text>
            <TouchableOpacity style={[s.emptyBtn, { backgroundColor: c.primary }]} onPress={() => router.push('/(tabs)/design')}>
              <Plus size={18} color="#FFF" /><Text style={[s.emptyBtnTxt, { fontFamily: Typography.fonts.bodySemibold }]}>Create Design</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Stats */}
      <Text style={[s.secTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold, marginTop: Spacing['2xl'] }]}>Overview</Text>
      <View style={s.statsRow}>
        {[
          { icon: TrendingUp, val: `${stats.completed}`, label: 'Total Cuts', col: c.primary },
          { icon: Layers, val: `${objCount}`, label: 'Objects', col: c.accent },
          { icon: Clock, val: stats.totalCutTime > 0 ? formatTime(Math.round(stats.totalCutTime / 1000)) : '0s', label: 'Cut Time', col: c.success },
        ].map((st, i) => (
          <View key={i} style={[s.statCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <st.icon size={20} color={st.col} />
            <Text style={[s.statVal, { color: c.text, fontFamily: Typography.fonts.heading }]}>{st.val}</Text>
            <Text style={[s.statLbl, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>{st.label}</Text>
          </View>
        ))}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: { marginBottom: 20 },
  greet: { fontSize: 15, marginBottom: 2 },
  title: { fontSize: 30, letterSpacing: -0.5 },
  connCard: { borderRadius: 20, padding: 20, marginBottom: 24, ...Shadows.lg },
  connRow: { flexDirection: 'row', alignItems: 'center' },
  connIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  connInfo: { flex: 1, marginLeft: 16 },
  connTitle: { fontSize: 17, fontFamily: Typography.fonts.heading, color: '#FFF' },
  connSub: { fontSize: 13, fontFamily: Typography.fonts.body, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  connStatusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', gap: 8 },
  connDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80' },
  connStatusTxt: { fontSize: 13, fontFamily: Typography.fonts.bodyMedium, color: 'rgba(255,255,255,0.9)' },
  secTitle: { fontSize: 20, marginBottom: 16 },
  secRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  seeAll: { fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 32 },
  actCard: { width: (SW - 52) / 2, padding: 16, borderRadius: 16, borderWidth: 1 },
  actIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  actLabel: { fontSize: 15, marginBottom: 2 },
  actDesc: { fontSize: 11 },
  designCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 24 },
  designRow: { flexDirection: 'row', alignItems: 'center' },
  designIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  designInfo: { flex: 1, marginLeft: 14 },
  designName: { fontSize: 15 },
  designMeta: { fontSize: 11, marginTop: 2 },
  cutSmallBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  cutSmallTxt: { color: '#FFF', fontSize: 13 },
  jobItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  jobDot: { width: 10, height: 10, borderRadius: 5 },
  jobInfo: { flex: 1, marginLeft: 12 },
  jobName: { fontSize: 14 },
  jobMeta: { fontSize: 11, marginTop: 2 },
  empty: { alignItems: 'center', padding: 32, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed' },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 17, marginBottom: 8 },
  emptyDesc: { fontSize: 13, textAlign: 'center', marginBottom: 20 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  emptyBtnTxt: { color: '#FFF', fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, gap: 8 },
  statVal: { fontSize: 24 },
  statLbl: { fontSize: 11 },
});
