export function tableHelper(request: any, getData: Function) {
  const setShow = async (value: any) => {
    request.show = value;
    request.page = 1;
    await getData();
  };

  const setPage = async (value: any) => {
    request.page = value;
    await getData();
  };

  const setFilter = async (fieldName: string, value: any) => {
    request[fieldName] = value;
    request.page = 1;
    await getData();
  };

  const setSort = async (sortBy: any, sortDirection: 'asc' | 'desc') => {
    request.sortBy = sortBy;
    request.sortDirection = sortDirection;
    request.page = 1;
    await getData();
  };

  return {
    setShow,
    setPage,
    setFilter,
    setSort,
  };
}
