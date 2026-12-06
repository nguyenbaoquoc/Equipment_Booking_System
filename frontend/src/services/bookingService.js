import api from "./api";

export const createBookingApi = async ({
  equipmentId,
  startTime,
  endTime,
  purpose,
}) => {
  const response = await api.post("/bookings", {
    equipmentId,
    startTime,
    endTime,
    purpose,
  });
  return response.data.result;
};

export const getMyBookingsApi = async () => {
  const response = await api.get("/bookings/my-bookings");
  return response.data.result || [];
};

export const getBookingByIdApi = async (bookingId) => {
  const response = await api.get(`/bookings/${bookingId}`);
  return response.data.result;
};

export const cancelBookingApi = async (bookingId, { reason } = {}) => {
  const payload =
    reason && reason.trim() ? { reason: reason.trim() } : {};
  const response = await api.patch(`/bookings/${bookingId}/cancel`, payload);
  return response.data;
};

export const getAllBookingsApi = async ({
  equipmentId,
  userId,
  status,
  from,
  to,
} = {}) => {
  const params = {};
  if (equipmentId) params.equipmentId = equipmentId;
  if (userId) params.userId = userId;
  if (status) params.status = status;
  if (from) params.from = from;
  if (to) params.to = to;

  const response = await api.get("/bookings", { params });
  return response.data.result || [];
};

export const getAllCancellationsApi = async () => {
  const response = await api.get("/bookings/cancellations");
  return response.data.result || [];
};
