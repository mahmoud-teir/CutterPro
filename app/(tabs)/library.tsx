/**
 * Library Screen — Browse Device Catalog and My Designs.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, RefreshControl, Dimensions, Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  FolderOpen, Layers, Plus, Trash2, ChevronRight, Smartphone, Laptop, Watch, Tablet
} from 'lucide-react-native';
import { Colors, Typography, Shadows } from '../../src/constants/theme';
import { getTemplates, initDatabase, deleteTemplate } from '../../src/services/database';
import { useDesignStore } from '../../src/store/designStore';
import { CATALOG, DeviceCategory, DeviceBrand, DeviceModel, DeviceTemplate } from '../../src/data/catalog';

const SW = Dimensions.get('window').width;
const COL_COUNT = SW > 600 ? 3 : 2;
const CARD_WIDTH = (SW - 40 - (COL_COUNT - 1) * 16) / COL_COUNT;

// Icon mapper helper
const getIcon = (name: string, color: string, size = 32) => {
  switch (name) {
    case 'Smartphone': return <Smartphone size={size} color={color} strokeWidth={1.5} />;
    case 'Laptop': return <Laptop size={size} color={color} strokeWidth={1.5} />;
    case 'Watch': return <Watch size={size} color={color} strokeWidth={1.5} />;
    case 'Tablet': return <Tablet size={size} color={color} strokeWidth={1.5} />;
    default: return <FolderOpen size={size} color={color} strokeWidth={1.5} />;
  }
};

export default function LibraryScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { loadTemplate } = useDesignStore();
  
  // Drill-down State
  const [activeTab, setActiveTab] = useState<'catalog' | 'my-designs'>('catalog');
  const [activeCategory, setActiveCategory] = useState<DeviceCategory | null>(null);
  const [activeBrand, setActiveBrand] = useState<DeviceBrand | null>(null);
  const [activeModel, setActiveModel] = useState<DeviceModel | null>(null);

  // My Designs State
  const [myTemplates, setMyTemplates] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadMyDesigns = useCallback(async () => {
    try {
      await initDatabase();
      const data = await getTemplates(); // Get all saved templates
      setMyTemplates(data);
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => { 
    if (activeTab === 'my-designs') {
      loadMyDesigns(); 
    }
  }, [activeTab, loadMyDesigns]);

  const onRefresh = useCallback(async () => {
    if (activeTab === 'my-designs') {
      setRefreshing(true);
      await loadMyDesigns();
      setRefreshing(false);
    }
  }, [activeTab, loadMyDesigns]);

  // Action Handlers
  const handleOpenTemplate = (tplData: string) => {
    try {
      const data = JSON.parse(tplData);
      loadTemplate(data);
      router.push('/(tabs)/design');
    } catch (e) {
      Alert.alert('Error', 'Could not open template data');
    }
  };

  const handleDeleteMyDesign = (id: string, name: string) => {
    Alert.alert('Delete Design', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteTemplate(id);
        loadMyDesigns();
      } }
    ]);
  };

  // Breadcrumb navigation
  const handleBreadcrumbClick = (level: number) => {
    if (level === 0) {
      setActiveCategory(null);
      setActiveBrand(null);
      setActiveModel(null);
    } else if (level === 1) {
      setActiveBrand(null);
      setActiveModel(null);
    } else if (level === 2) {
      setActiveModel(null);
    }
  };

  const renderBreadcrumbs = () => {
    if (activeTab !== 'catalog') return null;
    
    return (
      <View style={s.breadcrumbRow}>
        <TouchableOpacity onPress={() => handleBreadcrumbClick(0)}>
          <Text style={[s.breadcrumbText, { color: !activeCategory ? c.text : c.textMuted }]}>Catalog</Text>
        </TouchableOpacity>
        
        {activeCategory && (
          <>
            <ChevronRight size={16} color={c.border} style={s.breadcrumbIcon} />
            <TouchableOpacity onPress={() => handleBreadcrumbClick(1)}>
              <Text style={[s.breadcrumbText, { color: !activeBrand ? c.text : c.textMuted }]}>{activeCategory.name}</Text>
            </TouchableOpacity>
          </>
        )}
        
        {activeBrand && (
          <>
            <ChevronRight size={16} color={c.border} style={s.breadcrumbIcon} />
            <TouchableOpacity onPress={() => handleBreadcrumbClick(2)}>
              <Text style={[s.breadcrumbText, { color: !activeModel ? c.text : c.textMuted }]}>{activeBrand.name}</Text>
            </TouchableOpacity>
          </>
        )}

        {activeModel && (
          <>
            <ChevronRight size={16} color={c.border} style={s.breadcrumbIcon} />
            <TouchableOpacity>
              <Text style={[s.breadcrumbText, { color: c.text }]}>{activeModel.name}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    );
  };

  const renderCatalogView = () => {
    // LEVEL 4: Templates for a specific Model
    if (activeModel) {
      return (
        <View style={s.grid}>
          {activeModel.templates.map((tpl) => (
            <TouchableOpacity 
              key={tpl.id} 
              style={[s.catalogCard, { backgroundColor: c.surface, borderColor: c.border }]}
              onPress={() => handleOpenTemplate(tpl.data)}
              activeOpacity={0.8}
            >
              <View style={[s.previewBox, { backgroundColor: c.canvasBackground, borderColor: c.border }]}>
                <Layers size={32} color={c.primary} />
              </View>
              <View style={s.cardInfo}>
                <Text style={[s.cardTitle, { color: c.text }]} numberOfLines={1}>{tpl.name}</Text>
                <Text style={[s.cardSub, { color: c.textSecondary }]} numberOfLines={1}>Vector Template</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // LEVEL 3: Models for a specific Brand
    if (activeBrand) {
      return (
        <View style={s.list}>
          {activeBrand.models.map((model) => (
            <TouchableOpacity
              key={model.id}
              style={[s.listItem, { backgroundColor: c.surface, borderColor: c.border }]}
              onPress={() => setActiveModel(model)}
            >
              <Text style={[s.listTitle, { color: c.text }]}>{model.name}</Text>
              <View style={s.badge}>
                <Text style={s.badgeTxt}>{model.templates.length} Templates</Text>
              </View>
              <ChevronRight size={20} color={c.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // LEVEL 2: Brands for a specific Category
    if (activeCategory) {
      return (
        <View style={s.grid}>
          {activeCategory.brands.map((brand) => (
            <TouchableOpacity 
              key={brand.id} 
              style={[s.brandCard, { backgroundColor: c.surface, borderColor: c.border }]}
              onPress={() => setActiveBrand(brand)}
              activeOpacity={0.8}
            >
              <Text style={[s.brandName, { color: c.text }]}>{brand.name}</Text>
              <Text style={[s.brandSub, { color: c.textMuted }]}>{brand.models.length} Models</Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // LEVEL 1: Categories
    return (
      <View style={s.grid}>
        {CATALOG.map((cat) => (
          <TouchableOpacity 
            key={cat.id} 
            style={[s.categoryCard, { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={() => setActiveCategory(cat)}
            activeOpacity={0.8}
          >
            <View style={[s.iconCircle, { backgroundColor: c.canvasBackground }]}>
              {getIcon(cat.icon, c.primary, 36)}
            </View>
            <Text style={[s.catName, { color: c.text }]}>{cat.name}</Text>
            <Text style={[s.catSub, { color: c.textSecondary }]}>{cat.brands.length} Brands</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderMyDesignsView = () => {
    if (myTemplates.length === 0) {
      return (
        <View style={[s.empty, { borderColor: c.border, backgroundColor: c.surface }]}>
          <FolderOpen size={48} color={c.textMuted} strokeWidth={1.5} />
          <Text style={[s.emptyTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>
            No templates found
          </Text>
          <Text style={[s.emptyDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
            You haven't saved any designs as templates yet.
          </Text>
        </View>
      );
    }

    return (
      <View style={s.grid}>
        {myTemplates.map((tpl) => (
          <View key={tpl.id} style={[s.catalogCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <TouchableOpacity
              style={[s.previewBox, { backgroundColor: c.canvasBackground, borderColor: c.border }]}
              activeOpacity={0.8}
              onPress={() => handleOpenTemplate(tpl.data)}
            >
              <Layers size={32} color={c.textMuted} />
            </TouchableOpacity>
            
            <View style={s.cardInfoRow}>
              <View style={s.infoLeft}>
                <Text style={[s.cardTitle, { color: c.text }]} numberOfLines={1}>{tpl.name}</Text>
                <Text style={[s.cardSub, { color: c.textMuted }]} numberOfLines={1}>{tpl.category.toUpperCase()}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDeleteMyDesign(tpl.id, tpl.name)} style={s.moreBtn}>
                <Trash2 size={16} color={c.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScrollView
      style={[s.root, { backgroundColor: c.background }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
    >
      <View style={s.header}>
        <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.heading }]}>Library</Text>
        <TouchableOpacity style={[s.addBtn, { backgroundColor: c.primary }]} onPress={() => router.push('/(tabs)/design')}>
          <Plus size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Main Tabs */}
      <View style={s.tabsRow}>
        <TouchableOpacity
          style={[s.tabBtn, { backgroundColor: activeTab === 'catalog' ? c.primary : c.surfaceElevated }]}
          onPress={() => setActiveTab('catalog')}
        >
          <Text style={[s.tabTxt, { color: activeTab === 'catalog' ? '#FFF' : c.textSecondary, fontFamily: activeTab === 'catalog' ? Typography.fonts.bodySemibold : Typography.fonts.body }]}>
            Device Catalog
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tabBtn, { backgroundColor: activeTab === 'my-designs' ? c.primary : c.surfaceElevated }]}
          onPress={() => setActiveTab('my-designs')}
        >
          <Text style={[s.tabTxt, { color: activeTab === 'my-designs' ? '#FFF' : c.textSecondary, fontFamily: activeTab === 'my-designs' ? Typography.fonts.bodySemibold : Typography.fonts.body }]}>
            My Designs
          </Text>
        </TouchableOpacity>
      </View>

      {/* Breadcrumbs for Catalog */}
      {renderBreadcrumbs()}

      {/* Content Render */}
      {activeTab === 'catalog' ? renderCatalogView() : renderMyDesignsView()}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 30, letterSpacing: -0.5 },
  addBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', ...Shadows.sm },
  
  tabsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  tabTxt: { fontSize: 14 },

  breadcrumbRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' },
  breadcrumbText: { fontSize: 16, fontFamily: Typography.fonts.bodySemibold },
  breadcrumbIcon: { marginHorizontal: 8 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  
  // Category Cards
  categoryCard: { width: CARD_WIDTH, padding: 20, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  catName: { fontSize: 16, fontFamily: Typography.fonts.bodySemibold, marginBottom: 4 },
  catSub: { fontSize: 12, fontFamily: Typography.fonts.body },

  // Brand Cards
  brandCard: { width: CARD_WIDTH, padding: 24, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  brandName: { fontSize: 18, fontFamily: Typography.fonts.bodySemibold, marginBottom: 6 },
  brandSub: { fontSize: 12, fontFamily: Typography.fonts.body },

  // List Items (Models)
  list: { flexDirection: 'column', gap: 12 },
  listItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1 },
  listTitle: { flex: 1, fontSize: 16, fontFamily: Typography.fonts.bodySemibold },
  badge: { backgroundColor: 'rgba(59, 130, 246, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginRight: 12 },
  badgeTxt: { color: '#3B82F6', fontSize: 12, fontFamily: Typography.fonts.bodySemibold },

  // Template/My Design Cards
  catalogCard: { width: CARD_WIDTH, borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 8 },
  previewBox: { height: CARD_WIDTH * 0.8, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 0.5 },
  cardInfo: { padding: 12, alignItems: 'center' },
  cardInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  infoLeft: { flex: 1, paddingRight: 8 },
  cardTitle: { fontSize: 14, fontFamily: Typography.fonts.bodySemibold, marginBottom: 2 },
  cardSub: { fontSize: 11, fontFamily: Typography.fonts.body },
  moreBtn: { padding: 4 },

  empty: { alignItems: 'center', padding: 40, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', marginTop: 20 },
  emptyTitle: { fontSize: 18, marginTop: 16, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
