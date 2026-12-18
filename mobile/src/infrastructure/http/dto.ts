export interface SlotDto {
  id: string;
  startsAt: string;
  endsAt: string;
  durationInMinutes: number;
  available: boolean;
}

export interface BookingDto {
  id: string;
  customerName: string;
  customerEmail: string;
  placedAt: string;
  slot: {
    id: string;
    startsAt: string;
    endsAt: string;
  };
}

export interface BookingPolicyDto {
  maxUpcomingBookingsPerCustomer: number;
}

export interface ApiErrorDto {
  statusCode: number;
  code: string;
  message: string | string[];
}
