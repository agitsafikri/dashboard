import client from './client';

const getData = (type: string, url: any, request = {}) =>
  client.getInstance(type).get(url, { params: request });
const postData = (type: string, url: any, data: any, options = {}) =>
  client.getInstance(type).post(url, data, options);
const patchData = (type: string, url: any, data: any) =>
  client.getInstance(type).patch(url, data);
const putData = (type: string, url: any, data: any) =>
  client.getInstance(type).put(url, data);
const destroyData = (type: string, url: any) =>
  client.getInstance(type).delete(url);
const uploadData = (type: string, url: any, data: any) =>
  client
    .getInstance(type)
    .post(url, data, { headers: { 'Content-Type': 'multipart/form-data' } });
const downloadFile = (type: string, url: any, request: any = []) =>
  client.getInstance(type).get(url, { responseType: 'blob', params: request });
const errorHelper = (err: any) => {
  const error = err?.response?.data;
  return {
    message: error?.message || 'Jaringan Bermasalah',
    success: error?.success || false,
  };
};
export {
  getData,
  postData,
  patchData,
  putData,
  destroyData,
  uploadData,
  downloadFile,
  errorHelper,
};
