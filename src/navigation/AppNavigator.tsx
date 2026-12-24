import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator, DrawerScreenProps } from '@react-navigation/drawer';
import { DrawerParamList } from './types';
import { CustomDrawerContent } from '../components/CustomDrawerContent';
import { DocumentEditorScreen } from '../screens/DocumentEditorScreen';
import { SavedDocumentsScreen } from '../screens/SavedDocumentsScreen';
import { PresetsScreen } from '../screens/PresetsScreen';
import { FirmProfilesScreen } from '../screens/FirmProfilesScreen';
import { COLORS } from '../utils/compactTheme';

const Drawer = createDrawerNavigator<DrawerParamList>();

function QuotationRoute({ route }: DrawerScreenProps<DrawerParamList, 'GenerateQuotation'>) {
  return (
    <DocumentEditorScreen
      docType="QUOTATION"
      documentId={route.params?.documentId}
      nonce={route.params?.nonce}
    />
  );
}

function BillRoute({ route }: DrawerScreenProps<DrawerParamList, 'GenerateBill'>) {
  return (
    <DocumentEditorScreen
      docType="INVOICE"
      documentId={route.params?.documentId}
      nonce={route.params?.nonce}
    />
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Drawer.Navigator
        initialRouteName="GenerateBill"
        drawerContent={(props) => <CustomDrawerContent {...props} />}
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.primary, height: 50 },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontSize: 15, fontWeight: '700' },
          drawerStyle: { width: 270 },
        }}
      >
        <Drawer.Screen
          name="GenerateBill"
          component={BillRoute}
          options={{ title: 'Generate Tax Invoice' }}
        />
        <Drawer.Screen
          name="GenerateQuotation"
          component={QuotationRoute}
          options={{ title: 'Generate Quotation' }}
        />
        <Drawer.Screen
          name="SavedDocuments"
          component={SavedDocumentsScreen}
          options={{ title: 'Saved Documents' }}
        />
        <Drawer.Screen
          name="Presets"
          component={PresetsScreen}
          options={{ title: 'Item & Service Presets' }}
        />
        <Drawer.Screen
          name="FirmProfiles"
          component={FirmProfilesScreen}
          options={{ title: 'Firm Profiles' }}
        />
      </Drawer.Navigator>
    </NavigationContainer>
  );
}
