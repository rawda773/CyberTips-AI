import api from './api';

const contactService = {
  async submitInquiry(payload) {
    try {
      const response = await api.post('/contact', payload);
      return response.data;
    } catch (error) {
      console.error('Contact inquiry API failed:', error.response || error.message);
      return {
        success: false,
        message: error.response?.data?.message || 'Unable to send inquiry at this time.'
      };
    }
  }
};

export default contactService;
