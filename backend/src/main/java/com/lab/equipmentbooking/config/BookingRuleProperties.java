package com.lab.equipmentbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Min;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@ConfigurationProperties(prefix = "app.booking-rules")
@Validated
@Getter
@Setter
@FieldDefaults(level = AccessLevel.PRIVATE)
public class BookingRuleProperties {

    @Min(value = 1, message = "Thời lượng đặt tối đa phải ít nhất là 1 giờ")
    int maxDurationHours = 4;

    @Min(value = 1, message = "Số ngày đặt trước tối đa phải ít nhất là 1 ngày")
    int maxAdvanceDays = 14;

    @Min(value = 1, message = "Số lượt đặt trong ngày tối đa 1 lượt")
    int maxBookingPerDay = 1;

    @Min(value = 1, message = "Số lượt đặt trong tuần tối đa 4 lượt")
    int maxBookingPerWeek = 4;

    @Min(value = 1, message = "Số lượt đặt trong tháng tối đa 10 lượt")
    int maxBookingPerMonth = 10;
}
