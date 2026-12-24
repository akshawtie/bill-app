import React from 'react';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS } from '../utils/compactTheme';

interface NavRow {
  route: keyof import('../navigation/types').DrawerParamList;
  label: string;
  badge?: string;
}

const NAV_ITEMS: NavRow[] = [
  { route: 'GenerateQuotation', label: 'Generate Quotation', badge: 'QT-' },
  { route: 'GenerateBill', label: 'Generate Bill / Tax Invoice', badge: 'INV-' },
  { route: 'SavedDocuments', label: 'Saved Documents' },
  { route: 'Presets', label: 'Item & Service Presets' },
  { route: 'FirmProfiles', label: 'Firm Profiles' },
];

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { firms, activeFirm, setActiveFirm, documents, presets } = useApp();
  const activeRoute = props.state.routes[props.state.index]?.name;

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.scroll}>
      {/* Top of Sidebar: Firm Profiles Manager */}
      <View style={styles.firmSection}>
        <View style={styles.firmHeaderRow}>
          <Text style={styles.sectionLabel}>ACTIVE FIRM PROFILE</Text>
          <TouchableOpacity
            onPress={() => props.navigation.navigate('FirmProfiles')}
            style={styles.manageBtn}
          >
            <Text style={styles.manageBtnText}>+ Manage</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.activeFirmBox}>
          <Text style={styles.activeFirmName} numberOfLines={2}>
            {activeFirm.name}
          </Text>
          <Text style={styles.activeFirmSub} numberOfLines={1}>
            GSTIN: {activeFirm.gstin || 'N/A'}
          </Text>
        </View>

        {firms.length > 1 ? (
          <View style={styles.switchList}>
            <Text style={styles.switchHint}>Switch Firm:</Text>
            {firms.map((f) => {
              const isCurrent = f.id === activeFirm.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setActiveFirm(f.id)}
                  style={[styles.firmChip, isCurrent && styles.firmChipActive]}
                >
                  <Text
                    style={[styles.firmChipText, isCurrent && styles.firmChipTextActive]}
                    numberOfLines={1}
                  >
                    {isCurrent ? '● ' : '○ '}
                    {f.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Navigation Links */}
      <View style={styles.navSection}>
        <Text style={styles.sectionLabel}>MENU</Text>
        {NAV_ITEMS.map((item) => {
          const isFocused = activeRoute === item.route;
          let countBadge = item.badge;
          if (item.route === 'SavedDocuments') countBadge = String(documents.length);
          if (item.route === 'Presets') countBadge = String(presets.length);
          if (item.route === 'FirmProfiles') countBadge = String(firms.length);

          return (
            <TouchableOpacity
              key={item.route}
              onPress={() => {
                if (item.route === 'GenerateQuotation' || item.route === 'GenerateBill') {
                  props.navigation.navigate(item.route, { nonce: Date.now() });
                } else {
                  props.navigation.navigate(item.route);
                }
              }}
              style={[styles.navItem, isFocused && styles.navItemActive]}
            >
              <Text style={[styles.navText, isFocused && styles.navTextActive]}>
                {item.label}
              </Text>
              {countBadge ? (
                <View style={[styles.badge, isFocused && styles.badgeActive]}>
                  <Text style={[styles.badgeText, isFocused && styles.badgeTextActive]}>
                    {countBadge}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footerNote}>
        <Text style={styles.footerText}>Offline Ledger &amp; GST Billing</Text>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: COLORS.surface,
  },
  firmSection: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: '#F8FAFC',
  },
  firmHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.muted,
    textTransform: 'uppercase',
  },
  manageBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 3,
    backgroundColor: COLORS.surface,
  },
  manageBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  activeFirmBox: {
    padding: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 3,
  },
  activeFirmName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  activeFirmSub: {
    fontSize: 10.5,
    color: COLORS.muted,
    marginTop: 2,
  },
  switchList: {
    marginTop: 6,
    gap: 3,
  },
  switchHint: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  firmChip: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 3,
    backgroundColor: COLORS.surface,
  },
  firmChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  firmChipText: {
    fontSize: 11,
    color: COLORS.ink,
    fontWeight: '600',
  },
  firmChipTextActive: {
    color: '#FFFFFF',
  },
  navSection: {
    paddingHorizontal: 10,
    paddingTop: 10,
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  navItemActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  navText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.ink,
    flex: 1,
  },
  navTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: '#E5E7EB',
  },
  badgeActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.ink,
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  footerNote: {
    marginTop: 'auto',
    paddingHorizontal: 12,
    paddingTop: 16,
  },
  footerText: {
    fontSize: 10,
    color: COLORS.muted,
  },
});
