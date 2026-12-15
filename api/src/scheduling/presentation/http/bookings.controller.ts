import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  BOOKING_READ_THROTTLE,
  BOOKING_WRITE_THROTTLE,
} from '../../../config/throttling.js';
import { BookSlot } from '../../application/use-cases/book-slot.use-case.js';
import { ListCustomerBookings } from '../../application/use-cases/list-customer-bookings.use-case.js';
import type { BookingView } from '../../application/views/booking.view.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsQueryDto } from './dto/list-bookings.query-dto.js';

@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookSlot: BookSlot,
    private readonly listCustomerBookings: ListCustomerBookings,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle(BOOKING_WRITE_THROTTLE)
  create(@Body() body: CreateBookingDto): Promise<BookingView> {
    return this.bookSlot.execute(body);
  }

  @Get()
  @Throttle(BOOKING_READ_THROTTLE)
  list(@Query() query: ListBookingsQueryDto): Promise<BookingView[]> {
    return this.listCustomerBookings.execute(query.email);
  }
}
