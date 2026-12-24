import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { FirmProfile } from '../types/models';
import { COLORS, compactStyles } from '../utils/compactTheme';

interface FirmFormState {
  id?: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  state: string;
  bankDetails: string;
  termsAndConditions: string;
  logoBase64?: string;
  signatureBase64?: string;
}

const EMPTY_FORM: FirmFormState = {
  name: '',
  address: '',
  phone: '',
  email: '',
  gstin: '',
  state: '',
  bankDetails: '',
  termsAndConditions:
    '1. 50% advance required at booking confirmation.\n2. Balance payable on event completion.',
};

export function FirmProfilesScreen() {
  const { firms, activeFirmId, addFirm, updateFirm, deleteFirm, setActiveFirm } = useApp();
  const [editing, setEditing] = useState<FirmFormState | null>(null);

  const pickImageAsBase64 = async (field: 'logoBase64' | 'signatureBase64') => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Required', 'Media library permission is required to pick an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert('Error', 'Could not read image data. Please try another image.');
      return;
    }
    const mime = asset.mimeType || 'image/jpeg';
    const dataUri = `data:${mime};base64,${asset.base64}`;
    setEditing((prev) => (prev ? { ...prev, [field]: dataUri } : prev));
  };

  const handleSave = () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      Alert.alert('Required', 'Firm Name is required.');
      return;
    }
    if (editing.id) {
      const existing = firms.find((f) => f.id === editing.id);
      if (existing) {
        updateFirm({
          ...existing,
          ...editing,
          name: editing.name.trim(),
        });
      }
    } else {
      addFirm({
        name: editing.name.trim(),
        address: editing.address.trim(),
        phone: editing.phone.trim(),
        email: editing.email.trim(),
        gstin: editing.gstin.trim().toUpperCase(),
        state: editing.state.trim(),
        bankDetails: editing.bankDetails.trim(),
        termsAndConditions: editing.termsAndConditions.trim(),
        logoBase64: editing.logoBase64,
        signatureBase64: editing.signatureBase64,
      });
    }
    setEditing(null);
  };

  const confirmDelete = (firm: FirmProfile) => {
    if (firms.length <= 1) {
      Alert.alert('Cannot Delete', 'At least one firm profile must remain.');
      return;
    }
    Alert.alert('Delete Firm Profile', `Delete "${firm.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteFirm(firm.id) },
    ]);
  };

  if (editing) {
    return (
      <ScrollView style={compactStyles.screen} contentContainerStyle={compactStyles.scrollContent}>
        <View style={compactStyles.card}>
          <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
            <Text style={compactStyles.sectionTitle}>
              {editing.id ? 'EDIT FIRM PROFILE' : 'NEW FIRM PROFILE'}
            </Text>
            <TouchableOpacity onPress={() => setEditing(null)}>
              <Text style={{ fontSize: 12, color: COLORS.danger, fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Firm Name *</Text>
            <TextInput
              style={compactStyles.input}
              value={editing.name}
              onChangeText={(v) => setEditing({ ...editing, name: v })}
              placeholder="e.g. SHREE GANESH EVENTS"
            />
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Address</Text>
            <TextInput
              style={[compactStyles.input, compactStyles.multilineInput]}
              multiline
              value={editing.address}
              onChangeText={(v) => setEditing({ ...editing, address: v })}
              placeholder="Office address, City, PIN"
            />
          </View>

          <View style={compactStyles.row}>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>Phone</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.phone}
                onChangeText={(v) => setEditing({ ...editing, phone: v })}
                keyboardType="phone-pad"
                placeholder="+91 98..."
              />
            </View>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>Email</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.email}
                onChangeText={(v) => setEditing({ ...editing, email: v })}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="accounts@..."
              />
            </View>
          </View>

          <View style={compactStyles.row}>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>GSTIN</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.gstin}
                onChangeText={(v) => setEditing({ ...editing, gstin: v.toUpperCase() })}
                autoCapitalize="characters"
                placeholder="29AABCS1429B1Z5"
              />
            </View>
            <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
              <Text style={compactStyles.label}>State &amp; Code</Text>
              <TextInput
                style={compactStyles.input}
                value={editing.state}
                onChangeText={(v) => setEditing({ ...editing, state: v })}
                placeholder="Karnataka (29)"
              />
            </View>
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Bank Details / UPI ID</Text>
            <TextInput
              style={[compactStyles.input, compactStyles.multilineInput]}
              multiline
              value={editing.bankDetails}
              onChangeText={(v) => setEditing({ ...editing, bankDetails: v })}
              placeholder="Bank Name, A/C No, IFSC, UPI ID"
            />
          </View>

          <View style={compactStyles.fieldWrap}>
            <Text style={compactStyles.label}>Terms &amp; Conditions</Text>
            <TextInput
              style={[compactStyles.input, compactStyles.multilineInput]}
              multiline
              value={editing.termsAndConditions}
              onChangeText={(v) => setEditing({ ...editing, termsAndConditions: v })}
            />
          </View>

          {/* Logo & Signature Pickers */}
          <View style={[compactStyles.row, { marginTop: 4, marginBottom: 10 }]}>
            <View style={[styles.imagePickBox, { flex: 1 }]}>
              <Text style={compactStyles.label}>Firm Logo</Text>
              {editing.logoBase64 ? (
                <Image
                  source={{ uri: editing.logoBase64 }}
                  style={styles.thumb}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.emptyThumb}>No Logo</Text>
              )}
              <View style={compactStyles.row}>
                <TouchableOpacity
                  style={[compactStyles.btnOutline, { flex: 1 }]}
                  onPress={() => pickImageAsBase64('logoBase64')}
                >
                  <Text style={compactStyles.btnOutlineText}>Pick Logo</Text>
                </TouchableOpacity>
                {editing.logoBase64 ? (
                  <TouchableOpacity
                    style={compactStyles.btnDanger}
                    onPress={() => setEditing({ ...editing, logoBase64: undefined })}
                  >
                    <Text style={compactStyles.btnDangerText}>Clear</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={[styles.imagePickBox, { flex: 1 }]}>
              <Text style={compactStyles.label}>Signature / Stamp</Text>
              {editing.signatureBase64 ? (
                <Image
                  source={{ uri: editing.signatureBase64 }}
                  style={styles.thumb}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.emptyThumb}>No Signature</Text>
              )}
              <View style={compactStyles.row}>
                <TouchableOpacity
                  style={[compactStyles.btnOutline, { flex: 1 }]}
                  onPress={() => pickImageAsBase64('signatureBase64')}
                >
                  <Text style={compactStyles.btnOutlineText}>Pick Sign</Text>
                </TouchableOpacity>
                {editing.signatureBase64 ? (
                  <TouchableOpacity
                    style={compactStyles.btnDanger}
                    onPress={() => setEditing({ ...editing, signatureBase64: undefined })}
                  >
                    <Text style={compactStyles.btnDangerText}>Clear</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          <TouchableOpacity style={compactStyles.btnPrimary} onPress={handleSave}>
            <Text style={compactStyles.btnPrimaryText}>Save Firm Profile</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={compactStyles.screen} contentContainerStyle={compactStyles.scrollContent}>
      <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        <Text style={compactStyles.sectionTitle}>FIRM PROFILES ({firms.length})</Text>
        <TouchableOpacity
          style={compactStyles.btnPrimary}
          onPress={() => setEditing({ ...EMPTY_FORM })}
        >
          <Text style={compactStyles.btnPrimaryText}>+ Add Firm</Text>
        </TouchableOpacity>
      </View>

      {firms.map((firm) => {
        const isActive = firm.id === activeFirmId;
        return (
          <View
            key={firm.id}
            style={[
              compactStyles.card,
              isActive && { borderColor: COLORS.primary, borderWidth: 1.5 },
            ]}
          >
            <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 4 }]}>
              <Text style={styles.firmTitle} numberOfLines={1}>
                {firm.name}
              </Text>
              {isActive ? (
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>ACTIVE</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.firmSub}>{firm.address}</Text>
            <Text style={styles.firmSub}>
              GSTIN: {firm.gstin || 'N/A'} | {firm.phone}
            </Text>

            <View style={[compactStyles.row, { marginTop: 8 }]}>
              {!isActive ? (
                <TouchableOpacity
                  style={[compactStyles.btnPrimary, { flex: 1 }]}
                  onPress={() => setActiveFirm(firm.id)}
                >
                  <Text style={compactStyles.btnPrimaryText}>Set Active</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[compactStyles.btnOutline, { flex: 1 }]}
                onPress={() => setEditing({ ...firm })}
              >
                <Text style={compactStyles.btnOutlineText}>Edit</Text>
              </TouchableOpacity>
              {firms.length > 1 ? (
                <TouchableOpacity
                  style={compactStyles.btnDanger}
                  onPress={() => confirmDelete(firm)}
                >
                  <Text style={compactStyles.btnDangerText}>Delete</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  firmTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    flex: 1,
  },
  firmSub: {
    fontSize: 11.5,
    color: COLORS.muted,
    marginTop: 1,
  },
  activeBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  activeBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
  },
  imagePickBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 3,
    padding: 6,
    backgroundColor: '#F9FAFB',
    gap: 5,
  },
  thumb: {
    width: '100%',
    height: 46,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyThumb: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    paddingVertical: 14,
  },
});
