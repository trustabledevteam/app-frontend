import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import * as DocumentPicker from 'expo-document-picker';
import DateTimePicker from '@react-native-community/datetimepicker'; // <-- 1. IMPORT DATE PICKER

type Props = NativeStackScreenProps<RootStackParamList, 'SchemeApplication'>;

// --- HELPER COMPONENTS ---
const FormInput = ({ label, value, onChangeText, placeholder, keyboardType = 'default' }: any) => (
    <View style={styles.inputGroup}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor="#94A3B8"
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
        />
    </View>
);

const DocumentUploader = ({ label, fileName, onSelect }: any) => (
    <View style={styles.inputGroup}>
        <Text style={styles.label}>{label}</Text>
        <TouchableOpacity style={styles.uploadButton} onPress={onSelect}>
            <Text style={styles.uploadButtonText}>{fileName || 'Select Document'}</Text>
            <Text>📎</Text>
        </TouchableOpacity>
    </View>
);

const RadioGroup = ({ options, selectedValue, onSelect }: { options: string[], selectedValue: string, onSelect: (value: string) => void }) => (
    <View style={styles.radioGroupContainer}>
        {options.map(option => (
            <TouchableOpacity
                key={option}
                style={[styles.radioButton, selectedValue === option && styles.radioButtonSelected]}
                onPress={() => onSelect(option)}
            >
                <Text style={[styles.radioButtonText, selectedValue === option && styles.radioButtonTextSelected]}>{option}</Text>
            </TouchableOpacity>
        ))}
    </View>
);

const Checkbox = ({ label, value, onValueChange }: { label: string, value: boolean, onValueChange: (newValue: boolean) => void }) => (
    <TouchableOpacity style={styles.checkboxContainer} onPress={() => onValueChange(!value)}>
        <View style={[styles.checkbox, value && styles.checkboxChecked]}>
            {value && <Text style={styles.checkboxMark}>✓</Text>}
        </View>
        <Text style={styles.checkboxLabel}>{label}</Text>
    </TouchableOpacity>
);
// --- END HELPER COMPONENTS ---


export default function SchemeApplicationScreen({ route, navigation }: Props) {
    const { schemeId } = route.params;
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState<any>({});
    
    // States for document picker results
    const [panDoc, setPanDoc] = useState<any>(null);
    const [aadhaarDoc, setAadhaarDoc] = useState<any>(null);
    const [bankDoc, setBankDoc] = useState<any>(null);

    // --- 2. STATE AND HANDLERS FOR NEW COMPONENTS ---
    const [showDobPicker, setShowDobPicker] = useState(false);
    const [showNomineeDobPicker, setShowNomineeDobPicker] = useState(false);
    const [showNomineeSection, setShowNomineeSection] = useState(false);
    const [nomineeSameAsSubscriber, setNomineeSameAsSubscriber] = useState(false);
    const [nomineeIsMinor, setNomineeIsMinor] = useState(false);
    const [sameAsPermanent, setSameAsPermanent] = useState(false);

    const handleInputChange = (field: string, value: any) => {
        setFormData((prev: any) => ({ ...prev, [field]: value }));
    };

    const onDobChange = (event: any, selectedDate?: Date) => {
        setShowDobPicker(false);
        if (selectedDate) {
            handleInputChange('dob', selectedDate.toISOString().split('T')[0]);
        }
    };
    
    const onNomineeDobChange = (event: any, selectedDate?: Date) => {
        setShowNomineeDobPicker(false);
        if (selectedDate) {
            handleInputChange('nominee_dob', selectedDate.toISOString().split('T')[0]);
        }
    };

    const handleNomineeAddressToggle = (newValue: boolean) => {
        setNomineeSameAsSubscriber(newValue);
        if (newValue) {
            setFormData((prev: any) => ({
                ...prev,
                nominee_address: `${prev.present_address_line1 || ''} ${prev.present_address_line2 || ''}, ${prev.present_city || ''} - ${prev.present_pincode || ''}`.trim(),
            }));
        }
    };
    const handleSameAddressToggle = (newValue: boolean) => {
        setSameAsPermanent(newValue);
        if (newValue) {
            setFormData((prev: any) => ({
                ...prev,
                present_address_line1: prev.permanent_address_line1 || '',
                present_address_line2: prev.permanent_address_line2 || '',
                present_city: prev.permanent_city || '',
                present_state: prev.permanent_state || '',
                present_pincode: prev.permanent_pincode || '',
            }));
        }
    };
    // --- END NEW STATE AND HANDLERS ---


    useEffect(() => {
        const fetchExistingDetails = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { Alert.alert("Error", "You must be logged in."); navigation.goBack(); return; }
            
            // Fetch the user's single profile record
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found, which is ok
                console.error("Error fetching profile:", error);
            }
            
            if (data) {
                // Map the database columns to our form state
                const mappedData = {
                    full_name: data.full_name,
                    phone: data.phone,
                    dob: data.dob,
                    gender: data.gender,
                    pan_number: data.pan_number,
                    aadhaar_number: data.aadhaar_number,
                    permanent_address_line1: data.perm_address_line1,
                    permanent_address_line2: data.perm_address_line2,
                    permanent_city: data.perm_city,
                    permanent_state: data.perm_state,
                    permanent_pincode: data.perm_pincode,
                    present_address_line1: data.pres_address_line1,
                    present_address_line2: data.pres_address_line2,
                    present_city: data.pres_city,
                    present_state: data.pres_state,
                    present_pincode: data.pres_pincode,
                    employment_status: data.employment_status,
                    monthly_income: data.monthly_income,
                    employer_name: data.employer_name,
                    bank_name: data.bank_name,
                    account_number: data.account_number,
                    ifsc_code: data.ifsc_code,
                    account_type: data.account_type,
                    // Nominee and guardian fields...
                };
                setFormData(mappedData);
                
                if (data.perm_address_line1 && data.perm_address_line1 === data.pres_address_line1) {
                    setSameAsPermanent(true);
                }
            }
            setLoading(false);
        };
        fetchExistingDetails();
    }, []);

    const selectDocument = async (setter: Function) => {
        try {
            const result = await DocumentPicker.getDocumentAsync({});
            if (!result.canceled) { setter(result.assets[0]); }
        } catch (error) { Alert.alert("Error", "Failed to select document."); }
    };
    
    const handleSubmit = async () => {
        if (!formData.full_name || !formData.phone) {
            Alert.alert("Missing Information", "Please fill in your Full Name and Phone Number to continue.");
            return;
        }
        setIsSubmitting(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("User not found.");

            // --- 1. UPLOAD DOCUMENTS (Example for PAN Card) ---
            // You can add more for other documents like aadhaarDoc, bankDoc etc.
            if (panDoc) {
                const fileExt = panDoc.name.split('.').pop();
                const fileName = `pan-${Date.now()}.${fileExt}`;
                const filePath = `${user.id}/${schemeId}/${fileName}`;
                
                const { error: uploadError } = await supabase.storage
                    .from('documents') // Correct bucket name from your SQL
                    .upload(filePath, panDoc.uri, { contentType: panDoc.mimeType });

                if (uploadError) throw uploadError;
                
                // Create a record in the public.documents table
                await supabase.from('documents').insert({
                    owner_id: user.id, // Link to the profile
                    file_path: filePath,
                    document_type: 'PAN_CARD', // Example type
                    document_name: panDoc.name,
                    category: 'KYC'
                });
            }
            
            // --- 2. PREPARE AND UPDATE THE USER'S PROFILE ---
            // This object maps your form state to the correct database column names
            const profileUpdateData = {
                full_name: formData.full_name,
                phone: formData.phone,
                dob: formData.dob,
                gender: formData.gender,
                pan_number: formData.pan_number,
                aadhaar_number: formData.aadhaar_number,
                perm_address_line1: formData.permanent_address_line1,
                perm_address_line2: formData.permanent_address_line2,
                perm_city: formData.permanent_city,
                perm_state: formData.permanent_state,
                perm_pincode: formData.permanent_pincode,
                pres_address_line1: formData.present_address_line1,
                pres_address_line2: formData.present_address_line2,
                pres_city: formData.present_city,
                pres_state: formData.present_state,
                pres_pincode: formData.present_pincode,
                employment_status: formData.employment_status,
                monthly_income: formData.monthly_income,
                employer_name: formData.employer_name,
                bank_name: formData.bank_name,
                account_number: formData.account_number,
                ifsc_code: formData.ifsc_code,
                account_type: formData.account_type,
                verification_status: 'SUBMITTED'
            };

            const { error: profileError } = await supabase
                .from('profiles')
                .update(profileUpdateData)
                .eq('id', user.id); // IMPORTANT: Update only this user's profile

            if (profileError) throw profileError;
            
            // --- 3. CREATE THE PENDING REQUEST FOR THE OWNER ---
            const { error: requestError } = await supabase
                .from('scheme_join_requests')
                .insert({ 
                    subscriber_id: user.id, 
                    scheme_id: schemeId, 
                    status: 'PENDING' 
                })
                .select() // Ask Supabase to return the newly created row
                .single();
            
            if (requestError && requestError.code !== '23505') { 
                throw requestError; 
            }

             if (showNomineeSection && formData.nominee_name) {
                const nomineeData = {
                    // Note: We don't have an enrollment_id yet. This will be null.
                    // The owner's app should update this field upon acceptance.
                    // enrollment_id: null,
                    name: formData.nominee_name,
                    relationship: formData.nominee_relationship,
                    dob: formData.nominee_dob,
                    gender: formData.nominee_gender,
                    phone: formData.nominee_phone,
                    email: formData.nominee_email,
                    aadhaar_number: formData.nominee_aadhaar,
                    pan_number: formData.nominee_pan,
                    address: formData.nominee_address,
                    is_minor: formData.nominee_is_minor,
                    guardian_name: formData.nominee_is_minor ? formData.guardian_name : null,
                    guardian_relationship: formData.nominee_is_minor ? formData.guardian_relationship : null,
                };
                
                const { error: nomineeError } = await supabase
                    .from('scheme_nominees')
                    .insert(nomineeData);

                if (nomineeError) throw nomineeError;
            }

            // --- 4. SUCCESS ---
            Alert.alert("Success", "Your application has been sent! Track its status in the Applications section.");
            navigation.pop(2);

        } catch (error: any) {
            Alert.alert("Submission Error", error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return <SafeAreaView style={styles.centered}><ActivityIndicator size="large" /></SafeAreaView>;
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.backButton}>{'<'}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Joining Application</Text>
            </View>
            <ScrollView contentContainerStyle={styles.container}>
                <Text style={styles.sectionTitle}>Personal Details</Text>
                <FormInput label="Full Name" value={formData.full_name} onChangeText={(val: string) => handleInputChange('full_name', val)} placeholder="As per documents" />
                <FormInput label="Phone Number" value={formData.phone} onChangeText={(val: string) => handleInputChange('phone', val)} placeholder="10-digit number" keyboardType="numeric" />
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Date of Birth</Text>
                    <TouchableOpacity style={styles.input} onPress={() => setShowDobPicker(true)}>
                        <Text style={formData.dob ? styles.dateText : styles.placeholderText}>
                            {formData.dob ? new Date(formData.dob).toLocaleDateString('en-GB') : 'Select Date'}
                        </Text>
                    </TouchableOpacity>
                </View>
                {showDobPicker && (
                    <DateTimePicker value={formData.dob ? new Date(formData.dob) : new Date()} mode="date" display="spinner" onChange={onDobChange} />
                )}
                <View style={styles.inputGroup}><Text style={styles.label}>Gender</Text><RadioGroup options={['Male', 'Female', 'Other']} selectedValue={formData.gender} onSelect={(val) => handleInputChange('gender', val)} /></View>
                <Text style={styles.sectionTitle}>Identity Details</Text>
                <FormInput label="PAN Number" value={formData.pan_number} onChangeText={(val: string) => handleInputChange('pan_number', val)} placeholder="ABCDE1234F" />
                <FormInput label="Aadhaar Number" value={formData.aadhaar_number} onChangeText={(val: string) => handleInputChange('aadhaar_number', val)} placeholder="12-digit number" keyboardType="numeric" />
                <Text style={styles.sectionTitle}>Permanent Address</Text>
                <FormInput label="Address Line 1" value={formData.permanent_address_line1} onChangeText={(val: string) => handleInputChange('permanent_address_line1', val)} placeholder="House No., Building Name" />
                <FormInput label="Address Line 2" value={formData.permanent_address_line2} onChangeText={(val: string) => handleInputChange('permanent_address_line2', val)} placeholder="Area, Colony, Street" />
                <FormInput label="City" value={formData.permanent_city} onChangeText={(val: string) => handleInputChange('permanent_city', val)} placeholder="City" />
                <FormInput label="State" value={formData.permanent_state} onChangeText={(val: string) => handleInputChange('permanent_state', val)} placeholder="State" />
                <FormInput label="Pincode" value={formData.permanent_pincode} onChangeText={(val: string) => handleInputChange('permanent_pincode', val)} placeholder="6-digit pincode" keyboardType="numeric" />
                <Text style={styles.sectionTitle}>Present Address</Text>
                <Checkbox label="Same as Permanent Address" value={sameAsPermanent} onValueChange={handleSameAddressToggle} />
                <FormInput label="Address Line 1" value={formData.present_address_line1} onChangeText={(val: string) => handleInputChange('present_address_line1', val)} placeholder="House No., Building Name" />
                <FormInput label="Address Line 2" value={formData.present_address_line2} onChangeText={(val: string) => handleInputChange('present_address_line2', val)} placeholder="Area, Colony, Street" />
                <FormInput label="City" value={formData.present_city} onChangeText={(val: string) => handleInputChange('present_city', val)} placeholder="City" />
                <FormInput label="State" value={formData.present_state} onChangeText={(val: string) => handleInputChange('present_state', val)} placeholder="State" />
                <FormInput label="Pincode" value={formData.present_pincode} onChangeText={(val: string) => handleInputChange('present_pincode', val)} placeholder="6-digit pincode" keyboardType="numeric" />
                <Text style={styles.sectionTitle}>Employment Details</Text>
                <View style={styles.inputGroup}><Text style={styles.label}>Employment Status</Text><RadioGroup options={['Salaried', 'Self-employed', 'Business']} selectedValue={formData.employment_status} onSelect={(val) => handleInputChange('employment_status', val)} /></View>
                <FormInput label="Monthly Income" value={formData.monthly_income} onChangeText={(val: string) => handleInputChange('monthly_income', val)} placeholder="e.g., 50000" keyboardType="numeric" />
                <FormInput label="Employer Name" value={formData.employer_name} onChangeText={(val: string) => handleInputChange('employer_name', val)} placeholder="Company Name" />
                <Text style={styles.sectionTitle}>Banking Details</Text>
                <FormInput label="Bank Name" value={formData.bank_name} onChangeText={(val: string) => handleInputChange('bank_name', val)} placeholder="Name of your bank" />
                <FormInput label="Account Number" value={formData.account_number} onChangeText={(val: string) => handleInputChange('account_number', val)} placeholder="Bank account number" keyboardType="numeric" />
                <FormInput label="IFSC Code" value={formData.ifsc_code} onChangeText={(val: string) => handleInputChange('ifsc_code', val)} placeholder="11-character code" />
                <View style={styles.inputGroup}><Text style={styles.label}>Account Type</Text><RadioGroup options={['Savings', 'Current']} selectedValue={formData.account_type} onSelect={(val) => handleInputChange('account_type', val)} /></View>
                <Text style={styles.sectionTitle}>Document Upload</Text>
                <DocumentUploader label="PAN Card" fileName={panDoc?.name} onSelect={() => selectDocument(setPanDoc)} />
                <DocumentUploader label="Aadhaar Card" fileName={aadhaarDoc?.name} onSelect={() => selectDocument(setAadhaarDoc)} />
                <DocumentUploader label="Bank Proof" fileName={bankDoc?.name} onSelect={() => selectDocument(setBankDoc)} />

                {/* --- Nominee Section (optional) --- */}
                <Text style={styles.sectionTitle}>Nominee Details</Text>
                <Checkbox label="Add a nominee for this subscription" value={showNomineeSection} onValueChange={setShowNomineeSection} />
                {showNomineeSection && (
                    <>
                        <FormInput label="Nominee Name" value={formData.nominee_name} onChangeText={(val: string) => handleInputChange('nominee_name', val)} placeholder="Full name" />
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Date of Birth</Text>
                            <TouchableOpacity style={styles.input} onPress={() => setShowNomineeDobPicker(true)}>
                                <Text style={formData.nominee_dob ? styles.dateText : styles.placeholderText}>
                                    {formData.nominee_dob ? new Date(formData.nominee_dob).toLocaleDateString('en-GB') : 'Select Date'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        {showNomineeDobPicker && (
                            <DateTimePicker value={formData.nominee_dob ? new Date(formData.nominee_dob) : new Date()} mode="date" display="spinner" onChange={onNomineeDobChange} />
                        )}
                        <View style={styles.inputGroup}><Text style={styles.label}>Gender</Text><RadioGroup options={['Male', 'Female', 'Other']} selectedValue={formData.nominee_gender} onSelect={(val) => handleInputChange('nominee_gender', val)} /></View>
                        <FormInput label="Relationship" value={formData.nominee_relationship} onChangeText={(val: string) => handleInputChange('nominee_relationship', val)} placeholder="Relationship" />
                        <FormInput label="Nominee Phone" value={formData.nominee_phone} onChangeText={(val: string) => handleInputChange('nominee_phone', val)} placeholder="+91 98765 43210" keyboardType="numeric" />
                        <FormInput label="Nominee Email" value={formData.nominee_email} onChangeText={(val: string) => handleInputChange('nominee_email', val)} placeholder="nominee@email.com" />
                        <FormInput label="Nominee Aadhaar" value={formData.nominee_aadhaar} onChangeText={(val: string) => handleInputChange('nominee_aadhaar', val)} placeholder="1234 5678 9012" keyboardType="numeric" />
                        <FormInput label="Nominee PAN" value={formData.nominee_pan} onChangeText={(val: string) => handleInputChange('nominee_pan', val)} placeholder="ABCDE1234F" />
                        <Checkbox label="Nominee address same as subscriber" value={nomineeSameAsSubscriber} onValueChange={handleNomineeAddressToggle} />
                        <FormInput label="Nominee Address" value={formData.nominee_address} onChangeText={(val: string) => handleInputChange('nominee_address', val)} placeholder="Enter nominee's full address..." />
                        <Checkbox label="Nominee is a minor (below 18 years)" value={nomineeIsMinor} onValueChange={(val) => { setNomineeIsMinor(val); if (!val) { handleInputChange('guardian_name', ''); handleInputChange('guardian_relation', ''); } }} />
                        {nomineeIsMinor && (
                            <>
                                <Text style={[styles.sectionTitle, { marginTop: 8, marginBottom: 8 }]}>Guardian details required for minor nominee:</Text>
                                <FormInput label="Guardian Name" value={formData.guardian_name} onChangeText={(val: string) => handleInputChange('guardian_name', val)} placeholder="Full name" />
                                <FormInput label="Guardian Relation" value={formData.guardian_relation} onChangeText={(val: string) => handleInputChange('guardian_relation', val)} placeholder="Relation" />
                            </>
                        )}
                    </>
                )}

                <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? <ActivityIndicator color="white" /> : <Text style={styles.submitButtonText}>Submit Application</Text>}
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    backButton: { marginRight: 16, fontSize: 24, fontWeight: 'bold' },
    headerTitle: { fontSize: 20, fontWeight: 'bold' },
    container: { padding: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1E293B', marginTop: 16, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 4 },
    inputGroup: { marginBottom: 16 },
    label: { fontSize: 14, fontWeight: '500', color: '#334155', marginBottom: 6 },
    input: { height: 48, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#F8FAFC', justifyContent: 'center' },
    uploadButton: { height: 48, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#F8FAFC', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    uploadButtonText: { color: '#64748B' },
    submitButton: { backgroundColor: '#0EA5E9', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
    submitButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
    radioGroupContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, },
    radioButton: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#F1F5F9', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', },
    radioButtonSelected: { backgroundColor: '#0EA5E9', borderColor: '#0EA5E9', },
    radioButtonText: { color: '#334155', fontWeight: '500', },
    radioButtonTextSelected: { color: 'white', },
    checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, },
    checkbox: { width: 20, height: 20, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, marginRight: 10, justifyContent: 'center', alignItems: 'center', },
    checkboxChecked: { backgroundColor: '#0EA5E9', borderColor: '#0EA5E9', },
    checkboxMark: { color: 'white', fontWeight: 'bold', },
    checkboxLabel: { color: '#334155', },
    dateText: { color: '#1E293B', },
    placeholderText: { color: '#94A3B8', },
});
