// Same checks as backend/src/shared/kyc.js, run per step for instant feedback.
export const RULES = {
  name: /^[A-Za-z .]{2,80}$/,
  aadhaar: /^\d{12}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  account: /^\d{9,18}$/,
  pincode: /^\d{6}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
}

export const EMPTY_KYC = {
  fullName: '',
  email: '',
  dob: '',
  gender: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  zoneId: '',
  aadhaarNumber: '',
  panNumber: '',
  nameOnPan: '',
  accountHolderName: '',
  accountNumber: '',
  confirmAccountNumber: '',
  ifscCode: '',
  bankName: '',
  accountType: 'savings',
  profilePhoto: null,
  aadhaarFront: null,
  aadhaarBack: null,
  panImage: null,
  bankProof: null,
}

const age = (dob) => (dob ? (Date.now() - new Date(dob)) / (365.25 * 24 * 3600 * 1000) : NaN)

/** First problem in a step, or '' when the step is complete. */
export function checkStep(step, f) {
  const checks = {
    personal: [
      [f.profilePhoto, 'Upload your profile photo'],
      [RULES.name.test(f.fullName.trim()), 'Enter your full name (letters only)'],
      [!f.email || RULES.email.test(f.email), 'Enter a valid email address'],
      [age(f.dob) >= 18 && age(f.dob) < 100, 'You must be at least 18 years old'],
      [f.gender, 'Select gender'],
      [f.address.trim().length >= 5, 'Enter your full address'],
      [f.city.trim() && f.state, 'Enter your city and state'],
      [RULES.pincode.test(f.pincode), 'Pincode must be 6 digits'],
      [f.zoneId, 'Select your zone'],
    ],
    documents: [
      [RULES.aadhaar.test(f.aadhaarNumber), 'Aadhaar number must be 12 digits'],
      [f.aadhaarFront, 'Upload Aadhaar card front photo'],
      [f.aadhaarBack, 'Upload Aadhaar card back photo'],
      [RULES.pan.test(f.panNumber), 'Enter a valid PAN number (e.g. ABCDE1234F)'],
      [RULES.name.test(f.nameOnPan.trim()), 'Enter the name exactly as on the PAN card'],
      [f.panImage, 'Upload PAN card photo'],
    ],
    bank: [
      [RULES.name.test(f.accountHolderName.trim()), 'Enter the account holder name (letters only)'],
      [RULES.account.test(f.accountNumber), 'Bank account number must be 9 to 18 digits'],
      [f.accountNumber === f.confirmAccountNumber, 'Account numbers do not match'],
      [RULES.ifsc.test(f.ifscCode), 'Enter a valid 11-character IFSC code (e.g. SBIN0001234)'],
      [f.bankName.trim().length >= 2, 'Enter your bank name'],
      [f.bankProof, 'Upload a cancelled cheque or passbook photo'],
    ],
  }
  return (checks[step] || []).find(([ok]) => !ok)?.[1] || ''
}

/** Append every KYC field and document to a FormData. */
export function appendKyc(formData, f) {
  for (const [key, value] of Object.entries(f)) {
    if (value instanceof File) formData.append(key, value)
    else if (value !== null && value !== undefined) formData.append(key, String(value).trim())
  }
  return formData
}
