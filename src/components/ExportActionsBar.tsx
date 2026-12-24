import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Print from 'expo-print';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { captureRef } from 'react-native-view-shot';
import { BillDocument, FirmProfile } from '../types/models';
import { generateInvoiceHtml } from '../utils/pdfHtml';
import { COLORS } from '../utils/compactTheme';

interface ExportActionsBarProps {
  document: BillDocument;
  firm: FirmProfile;
  previewRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  onBeforeExport?: () => BillDocument;
}

function sanitizeFilePart(value: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || 'Client';
}

function buildPdfFilename(doc: BillDocument): string {
  const docPart = sanitizeFilePart(doc.docNumber || 'DOC');
  const clientPart = sanitizeFilePart(doc.clientName || 'Client');
  return `${docPart}_${clientPart}.pdf`;
}

export function ExportActionsBar({
  document,
  firm,
  previewRef,
  onBeforeExport,
}: ExportActionsBarProps) {
  const [busyAction, setBusyAction] = useState<'savePdf' | 'sharePdf' | 'saveImg' | null>(null);

  const getCurrentDoc = (): BillDocument => (onBeforeExport ? onBeforeExport() : document);

  const handleSavePdf = async () => {
    const activeDoc = getCurrentDoc();
    const html = generateInvoiceHtml(activeDoc, firm);

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        const w = window.open('', '_blank');
        if (w) {
          w.document.open();
          w.document.write(html);
          w.document.close();
          w.focus();
          w.print();
        } else {
          window.print();
        }
      }
      return;
    }

    try {
      setBusyAction('savePdf');
      const { uri } = await Print.printToFileAsync({ html });
      const filename = buildPdfFilename(activeDoc);
      const sourceFile = new File(uri);
      const destFile = new File(Paths.document, filename);
      await sourceFile.copy(destFile, { overwrite: true });
      Alert.alert('PDF Saved', `Saved to app documents:\n${filename}`);
    } catch (err) {
      Alert.alert('Save PDF Failed', err instanceof Error ? err.message : 'Unable to save PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSharePdf = async () => {
    const activeDoc = getCurrentDoc();
    const html = generateInvoiceHtml(activeDoc, firm);

    if (Platform.OS === 'web') {
      await handleSavePdf();
      return;
    }

    try {
      setBusyAction('sharePdf');
      const { uri } = await Print.printToFileAsync({ html });
      const filename = buildPdfFilename(activeDoc);
      const sourceFile = new File(uri);
      const destFile = new File(Paths.cache, filename);
      await sourceFile.copy(destFile, { overwrite: true });

      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert('Sharing Unavailable', 'Native sharing is not available on this device.');
        return;
      }
      await Sharing.shareAsync(destFile.uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Share ${activeDoc.docNumber}`,
        UTI: 'com.adobe.pdf',
      });
    } catch (err) {
      Alert.alert('Share PDF Failed', err instanceof Error ? err.message : 'Unable to share PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveImage = async () => {
    const activeDoc = getCurrentDoc();
    if (!previewRef.current) {
      Alert.alert('Preview Not Ready', 'Open the Live Preview first before saving as image.');
      return;
    }

    try {
      setBusyAction('saveImg');
      const uri = await captureRef(previewRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });

      if (Platform.OS === 'web') {
        const a = globalThis.document?.createElement('a');
        if (a) {
          a.href = uri;
          a.download = `${sanitizeFilePart(activeDoc.docNumber)}_${sanitizeFilePart(
            activeDoc.clientName || 'Client'
          )}.png`;
          a.click();
        }
        return;
      }

      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert(
          'Permission Required',
          'Gallery permission is required to save the invoice image.'
        );
        return;
      }

      await MediaLibrary.Asset.create(uri);
      Alert.alert('Image Saved', 'Invoice image saved to your photo gallery.');
    } catch (err) {
      Alert.alert(
        'Save Image Failed',
        err instanceof Error ? err.message : 'Unable to capture invoice image.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        style={[styles.btn, styles.btnPdf]}
        onPress={handleSavePdf}
        disabled={busyAction !== null}
      >
        {busyAction === 'savePdf' ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text style={styles.btnText}>Save PDF</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btn, styles.btnShare]}
        onPress={handleSharePdf}
        disabled={busyAction !== null}
      >
        {busyAction === 'sharePdf' ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text style={styles.btnText}>Share PDF</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btn, styles.btnImg]}
        onPress={handleSaveImage}
        disabled={busyAction !== null}
      >
        {busyAction === 'saveImg' ? (
          <ActivityIndicator size="small" color="#111827" />
        ) : (
          <Text style={[styles.btnText, { color: COLORS.ink }]}>Save Image</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  btn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPdf: {
    backgroundColor: COLORS.primary,
  },
  btnShare: {
    backgroundColor: COLORS.accent,
  },
  btnImg: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
});
