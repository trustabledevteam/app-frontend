import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Image,
} from 'react-native';

// Props definition for the component
type DrawerMenuProps = {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
};

// Reusable component for each menu item
const MenuItem = ({ iconSource, text }: { iconSource: any; text: string }) => (
  <TouchableOpacity style={styles.menuItem}>
    <Image source={iconSource} style={styles.menuIcon} />
    <Text style={styles.menuText}>{text}</Text>
  </TouchableOpacity>
);

export default function DrawerMenu({ visible, onClose, onLogout }: DrawerMenuProps) {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.drawerContainer}>
          {/* Header */}
          <View style={styles.drawerHeader}>
            <Image source={require('../../assets/app_logo.png')} style={styles.logo} />
            <Text style={styles.headerTitle}>Trustable</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>{'<'}</Text>
            </TouchableOpacity>
          </View>

          {/* Menu Items */}
          <View style={styles.menuWrapper}>
            <MenuItem iconSource={require('../../assets/fund_black.png')} text="Banking details" />
            <MenuItem iconSource={require('../../assets/high_five.png')} text="My Ratings" />
            <MenuItem iconSource={require('../../assets/history.png')} text="History" />
            <MenuItem iconSource={require('../../assets/nominee.png')} text="Nominee Details" />
            <MenuItem iconSource={require('../../assets/kyc.png')} text="KYC status" />
            <MenuItem iconSource={require('../../assets/help.png')} text="Help and FAQ" />
            <MenuItem iconSource={require('../../assets/plan_icon.png')} text="Terms and conditions" />
          </View>

          <View style={styles.separator} />

          {/* Logout Button */}
          <TouchableOpacity style={styles.menuItem} onPress={onLogout}>
            <Image source={require('../../assets/pay_rem.png')} style={styles.menuIcon} />
            <Text style={styles.menuText}>Logout</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  drawerContainer: {
    width: '85%',
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 20,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  logo: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  closeButton: {
    marginLeft: 'auto',
    backgroundColor: '#F1F5F9',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#475569',
  },
  menuWrapper: {
    paddingVertical: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
  },
  menuIcon: {
    width: 24,
    height: 24,
    tintColor: '#3B82F6', // Use a consistent icon color
    marginRight: 20,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#334155',
  },
  separator: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 20,
    marginVertical: 10,
  },
});