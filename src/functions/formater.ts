export const formatPhoneNumber = (number: string) => {
  return `+62 ${number.slice(2)}`.replace(/(\d{4})/g, '$1 ');
};

export const removeSnakeCase = (str: string) => str.replace(/_/g, ' ');

// COD tetap huruf besar; enum lain dirapikan (BANK_TRANSFER -> Bank Transfer).
// convertSentenceCase tidak dipakai karena menghasilkan "Cod".
export const formatPaymentMethod = (method: string) => {
  if (!method) return '-';
  if (method === 'COD') return 'COD';
  if (method === 'BANK_TRANSFER') return 'Bank Transfer';
  return removeSnakeCase(method);
};

// sample input: "CUSTOMER_SERVICE" => "Customer Service"
export const convertSentenceCase = (str: string) => {
  let strings = str.split('_');
  for (let i = 0; i < strings.length; i++) {
    strings[i] =
      strings[i].charAt(0).toUpperCase() +
      strings[i].substring(1).toLowerCase();
  }
  return strings.join(' ');
};
