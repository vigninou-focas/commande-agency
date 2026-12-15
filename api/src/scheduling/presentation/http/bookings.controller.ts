import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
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
  create(@Body() body: CreateBookingDto): Promise<BookingView> {
    return this.bookSlot.execute(body);
  }

  @Get()
  list(@Query() query: ListBookingsQueryDto): Promise<BookingView[]> {
    return this.listCustomerBookings.execute(query.email);
  }
}
