/**
 * Jobs Screen — Cut job queue and history with database persistence.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Alert, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock, CheckCircle2, XCircle, Trash2, RotateCcw,
  Scissors, Zap, Gauge, Activity, AlertTriangle,
} from 'lucide-react-native';
import { Colors, Typography, Spacing } from '../../src/constants/theme';
import { useConnectionStore } from '../../src/store/connectionStore';
import { getRecentJobs, deleteJob, clearJobHistory, initDatabase } from '../../src/services/database';
import { formatTime } from '../../src/services/cuttingEngine';

type Tab = 'active' | 'history';

export default function JobsScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { activeJob, jobHistory: storeHistory } = useConnectionStore();

  const [tab, setTab] = useState<Tab>('active');
  const [dbJobs, setDbJobs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadJobs = useCallback(async () => {
    try {
      await initDatabase();
      const jobs = await getRecentJobs(50);
      setDbJobs(jobs);
    } catch {
      // Fallback to store
    }
  }, []);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadJobs();
    setRefreshing(false);
  }, [loadJobs]);

  const handleClearHistory = () => {
    Alert.alert('Clear History', 'Delete all completed and failed jobs?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearJobHistory();
          await loadJobs();
        },
      },
    ]);
  };

  const handleDeleteJob = async (id: string) => {
    await deleteJob(id);
    await loadJobs();
  };

  // Combine store and db jobs
  const allJobs = dbJobs.length > 0 ? dbJobs : storeHistory;
  const activeJobs = activeJob ? [activeJob] : [];
  const completedJobs = allJobs.filter((j: any) => j.status === 'completed');
  const failedJobs = allJobs.filter((j: any) => j.status === 'failed');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return c.success;
      case 'failed': return c.danger;
      case 'cutting': return c.primary;
      case 'queued': return c.warning;
      default: return c.textMuted;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return CheckCircle2;
      case 'failed': return XCircle;
      case 'cutting': return Activity;
      case 'queued': return Clock;
      default: return Clock;
    }
  };

  return (
    <ScrollView
      style={[s.root, { backgroundColor: c.background }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
    >
      {/* Header */}
      <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.heading }]}>Jobs</Text>

      {/* Tabs */}
      <View style={[s.tabs, { backgroundColor: c.surfaceElevated }]}>
        {(['active', 'history'] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[s.tab, tab === t && { backgroundColor: c.surface }]}
            onPress={() => setTab(t)}
          >
            <Text style={[s.tabTxt, { color: tab === t ? c.text : c.textMuted, fontFamily: tab === t ? Typography.fonts.bodySemibold : Typography.fonts.body }]}>
              {t === 'active' ? `Active (${activeJobs.length})` : `History (${completedJobs.length + failedJobs.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'active' ? (
        <>
          {activeJobs.length > 0 ? (
            activeJobs.map((job) => (
              <View key={job.id} style={[s.jobCard, { backgroundColor: c.surface, borderColor: c.primary }]}>
                <View style={s.jobHeader}>
                  <View style={s.jobLeft}>
                    <Activity size={18} color={c.primary} />
                    <Text style={[s.jobName, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>{job.name}</Text>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: c.primaryMuted }]}>
                    <Text style={[s.statusTxt, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>
                      {Math.round(job.progress)}%
                    </Text>
                  </View>
                </View>
                <View style={[s.progressTrack, { backgroundColor: c.surfaceElevated }]}>
                  <View style={[s.progressFill, { width: `${job.progress}%`, backgroundColor: c.primary }]} />
                </View>
                <View style={s.jobMeta}>
                  <View style={s.metaItem}>
                    <Zap size={12} color={c.textMuted} />
                    <Text style={[s.metaTxt, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                      {job.settings?.speed}mm/s
                    </Text>
                  </View>
                  <View style={s.metaItem}>
                    <Gauge size={12} color={c.textMuted} />
                    <Text style={[s.metaTxt, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                      {job.settings?.pressure}g
                    </Text>
                  </View>
                  <View style={s.metaItem}>
                    <Scissors size={12} color={c.textMuted} />
                    <Text style={[s.metaTxt, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                      {job.sentCommands}/{job.totalCommands} cmds
                    </Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={[s.emptyCard, { borderColor: c.border }]}>
              <Scissors size={36} color={c.textMuted} strokeWidth={1.2} />
              <Text style={[s.emptyTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>No active jobs</Text>
              <Text style={[s.emptyDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
                Start a cut from the Design tab to see it here
              </Text>
            </View>
          )}
        </>
      ) : (
        <>
          {/* History actions */}
          {(completedJobs.length + failedJobs.length) > 0 && (
            <TouchableOpacity style={[s.clearBtn, { backgroundColor: c.dangerMuted }]} onPress={handleClearHistory}>
              <Trash2 size={14} color={c.danger} />
              <Text style={[s.clearTxt, { color: c.danger, fontFamily: Typography.fonts.bodyMedium }]}>Clear History</Text>
            </TouchableOpacity>
          )}

          {/* Completed */}
          {completedJobs.length > 0 && (
            <>
              <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>
                COMPLETED ({completedJobs.length})
              </Text>
              {completedJobs.map((job: any, i: number) => {
                const StatusIcon = getStatusIcon(job.status);
                return (
                  <View key={job.id || i} style={[s.historyItem, { backgroundColor: c.surface, borderColor: c.border }]}>
                    <View style={[s.historyDot, { backgroundColor: c.successMuted }]}>
                      <StatusIcon size={14} color={c.success} />
                    </View>
                    <View style={s.historyInfo}>
                      <Text style={[s.historyName, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]} numberOfLines={1}>
                        {job.name}
                      </Text>
                      <Text style={[s.historyMeta, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                        {job.completed_at ? new Date(job.completed_at).toLocaleString() : 'Unknown'}
                      </Text>
                    </View>
                    <TouchableOpacity style={s.historyBtn} onPress={() => handleDeleteJob(job.id)}>
                      <Trash2 size={14} color={c.textMuted} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </>
          )}

          {/* Failed */}
          {failedJobs.length > 0 && (
            <>
              <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>
                FAILED ({failedJobs.length})
              </Text>
              {failedJobs.map((job: any, i: number) => (
                <View key={job.id || i} style={[s.historyItem, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <View style={[s.historyDot, { backgroundColor: c.dangerMuted }]}>
                    <XCircle size={14} color={c.danger} />
                  </View>
                  <View style={s.historyInfo}>
                    <Text style={[s.historyName, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]} numberOfLines={1}>
                      {job.name}
                    </Text>
                    <Text style={[s.historyMeta, { color: c.danger, fontFamily: Typography.fonts.mono }]}>
                      {job.error_message || 'Unknown error'}
                    </Text>
                  </View>
                  <TouchableOpacity style={s.historyBtn} onPress={() => handleDeleteJob(job.id)}>
                    <Trash2 size={14} color={c.textMuted} />
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}

          {/* Empty history */}
          {completedJobs.length === 0 && failedJobs.length === 0 && (
            <View style={[s.emptyCard, { borderColor: c.border }]}>
              <Clock size={36} color={c.textMuted} strokeWidth={1.2} />
              <Text style={[s.emptyTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>No job history</Text>
              <Text style={[s.emptyDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
                Completed and failed jobs will appear here
              </Text>
            </View>
          )}
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  title: { fontSize: 30, letterSpacing: -0.5, marginBottom: 20 },
  tabs: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabTxt: { fontSize: 14 },
  jobCard: { borderRadius: 16, borderWidth: 1.5, padding: 18, marginBottom: 16 },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  jobLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  jobName: { fontSize: 16 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusTxt: { fontSize: 13 },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: 6, borderRadius: 3 },
  jobMeta: { flexDirection: 'row', gap: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaTxt: { fontSize: 11 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: 10, marginBottom: 20 },
  clearTxt: { fontSize: 14 },
  secLabel: { fontSize: 12, letterSpacing: 1, marginBottom: 10, marginTop: 8, marginLeft: 4 },
  historyItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  historyDot: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  historyInfo: { flex: 1, marginLeft: 12 },
  historyName: { fontSize: 14, marginBottom: 2 },
  historyMeta: { fontSize: 11 },
  historyBtn: { padding: 8 },
  emptyCard: { alignItems: 'center', padding: 40, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', marginTop: 20 },
  emptyTitle: { fontSize: 18, marginTop: 12, marginBottom: 6 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
