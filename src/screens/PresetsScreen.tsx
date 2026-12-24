import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { GST_RATES, ItemPreset, UNIT_OPTIONS } from '../types/models';
import { COLORS, compactStyles } from '../utils/compactTheme';
import { formatINR } from '../utils/indianCurrency';

interface PresetForm {
  id?: string;
  name: string;
  defaultRate: string;
  defaultUnit: string;
  hsnSac: string;
  defaultGstPercent: number;
}

const EMPTY_PRESET: PresetForm = {
  name: '',
  defaultRate: '',
  defaultUnit: 'Set',
  hsnSac: '998596',
  defaultGstPercent: 18,
};

export function PresetsScreen() {
  const { presets, addPreset, updatePreset, deletePreset } = useApp();
  const [editing, setEditing] = useState<PresetForm | null>(null);

  const handleSave = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      Alert.alert('Required', 'Item / Service Name is required.');
      return;
    }
    const rateNum = parseFloat(editing.defaultRate) || 0;
    const payload = {
      name: editing.name.trim(),
      defaultRate: rateNum,
      defaultUnit: editing.defaultUnit.trim() || 'Units',
      hsnSac: editing.hsnSac.trim(),
      defaultGstPercent: editing.defaultGstPercent,
    };

    if (editing.id) {
      updatePreset({ id: editing.id, ...payload });
    } else {
      addPreset(payload);
    }
    setEditing(null);
  };

  const confirmDelete = (preset: ItemPreset) => {
    Alert.alert('Delete Preset', `Remove "${preset.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deletePreset(preset.id) },
    ]);
  };

  if (editing) {
    return (
      <ScrollView style={compactStyles.screen} contentContainerStyle={compactStyles.scrollContent}>
        <View style={compactStyles.card}>
          <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
            <Text style={compactStyles.sectionTitle}>
              {editing.id ? 'EDIT ITEM PRESET' : 'NEW ITEM PRESET'}
            </Text>
            <TouchableOpacity onPress={() => setEditing(null)}>
              <Text style={{ fontSize: 12, color: COLORS.danger, fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Item / Service Name *</Text>
            <TextInput
              style={compactStyles.input}
              value={editing.name}
              onChangeText={(v) => setEditing({ ...editing, name: v })}
              placeholder="e.g. LED Wall P3 (12x8 ft)"
            />
          </View>

          <View style={compactStyles.row}>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>Default Rate (₹)</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.defaultRate}
                onChangeText={(v) => setEditing({ ...editing, defaultRate: v })}
                keyboardType="numeric"
                placeholder="0.00"
              />
            </View>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>HSN / SAC Code</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.hsnSac}
                onChangeText={(v) => setEditing({ ...editing, hsnSac: v })}
                placeholder="998596"
              />
            </View>
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Default Unit (Tap or Type Custom)</Text>
            <View style={[compactStyles.row, { flexWrap: 'wrap', marginBottom: 4 }]}>
              {UNIT_OPTIONS.map((u) => {
                const active = editing.defaultUnit === u;
                return (
                  <TouchableOpacity
                    key={u}
                    style={[compactStyles.chip, active && compactStyles.chipActive]}
                    onPress={() => setEditing({ ...editing, defaultUnit: u })}
                  >
                    <Text style={[compactStyles.chipText, active && compactStyles.chipTextActive]}>
                      {u}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={compactStyles.input}
              value={editing.defaultUnit}
              onChangeText={(v) => setEditing({ ...editing, defaultUnit: v })}
              placeholder="Custom unit..."
            />
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Default GST %</Text>
            <View style={[compactStyles.row, { flexWrap: 'wrap' }]}>
              {GST_RATES.map((rate) => {
                const active = editing.defaultGstPercent === rate;
                return (
                  <TouchableOpacity
                    key={rate}
                    style={[compactStyles.chip, active && compactStyles.chipActive]}
                    onPress={() => setEditing({ ...editing, defaultGstPercent: rate })}
                  >
                    <Text style={[compactStyles.chipText, active && compactStyles.chipTextActive]}>
                      {rate}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TouchableOpacity
            style={[compactStyles.btnPrimary, { marginTop: 6 }]}
            onPress={handleSave}
          >
            <Text style={compactStyles.btnPrimaryText}>Save Preset</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={compactStyles.screen} contentContainerStyle={compactStyles.scrollContent}>
      <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        <Text style={compactStyles.sectionTitle}>ITEM &amp; SERVICE PRESETS ({presets.length})</Text>
        <TouchableOpacity
          style={compactStyles.btnPrimary}
          onPress={() => setEditing({ ...EMPTY_PRESET })}
        >
          <Text style={compactStyles.btnPrimaryText}>+ Add Preset</Text>
        </TouchableOpacity>
      </View>

      {presets.length === 0 ? (
        <View style={compactStyles.card}>
          <Text style={{ fontSize: 12, color: COLORS.muted }}>
            No presets saved yet. Tap "+ Add Preset" to create reusable items.
          </Text>
        </View>
      ) : (
        presets.map((p) => (
          <View key={p.id} style={compactStyles.card}>
            <Text style={styles.presetName}>{p.name}</Text>
            <Text style={styles.presetMeta}>
              Rate: ₹{formatINR(p.defaultRate)} / {p.defaultUnit} | HSN/SAC: {p.hsnSac || '-'} | GST:{' '}
              {p.defaultGstPercent}%
            </Text>
            <View style={[compactStyles.row, { marginTop: 6 }]}>
              <TouchableOpacity
                style={[compactStyles.btnOutline, { flex: 1 }]}
                onPress={() =>
                  setEditing({
                    id: p.id,
                    name: p.name,
                    defaultRate: String(p.defaultRate),
                    defaultUnit: p.defaultUnit,
                    hsnSac: p.hsnSac,
                    defaultGstPercent: p.defaultGstPercent,
                  })
                }
              >
                <Text style={compactStyles.btnOutlineText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={compactStyles.btnDanger}
                onPress={() => confirmDelete(p)}
              >
                <Text style={compactStyles.btnDangerText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  presetName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  presetMeta: {
    fontSize: 11.5,
    color: COLORS.muted,
    marginTop: 2,
  },
});
