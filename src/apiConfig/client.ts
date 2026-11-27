import axios from 'axios';
import { useAuthStore } from '~/modules/auth/stores/authStore';

const generateInstance = (baseURL: string | undefined) => {
  const options = {
    baseURL,
    timeout: 3600 * 60,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  };
  const http = axios.create(options);

  http.defaults.withCredentials = true;
  // Add a request interceptor

  const waitForStorageToBeReady = (config: any) => {
    const store = useAuthStore();
    const token = store.token;
    if (token) config.headers.Authorization = `Bearer ${token}`;

    return config;
  };

  http.interceptors.request.use(
    (config) => waitForStorageToBeReady(config),
    (requestError) => {
      return Promise.reject(requestError);
    }
  );

  // Add a response interceptor
  http.interceptors.response.use(
    (response) => response,
    (error) => {
      // Pada error jaringan, timeout, dan CORS, error.response tidak ada.
      // Tanpa optional chaining interceptor ini melempar TypeError dan
      // error aslinya hilang, sehingga semua kegagalan terlihat sama.
      if (error.response?.status === 401) {
        const store = useAuthStore();
        store.token = null;
      }

      return Promise.reject(error);
    }
  );
  return http;
};

export default class HttpClient {
  public static getInstance(envString: string) {
    switch (envString) {
      case 'api_url':
        return generateInstance(import.meta.env.VITE_BASE_URL);
      default:
        return generateInstance('');
    }
  }
}
