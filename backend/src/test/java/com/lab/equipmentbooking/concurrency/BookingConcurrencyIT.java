package com.lab.equipmentbooking.concurrency;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lab.equipmentbooking.constant.BookingStatus;
import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.dto.request.auth.AuthenticationRequest;
import com.lab.equipmentbooking.dto.request.auth.RegisterRequest;
import com.lab.equipmentbooking.dto.request.booking.BookingCancelRequest;
import com.lab.equipmentbooking.dto.request.booking.BookingCreationRequest;
import com.lab.equipmentbooking.entity.Booking;
import com.lab.equipmentbooking.entity.BookingCancellation;
import com.lab.equipmentbooking.entity.Equipment;
import com.lab.equipmentbooking.repository.BookingCancelRepository;
import com.lab.equipmentbooking.repository.BookingRepository;
import com.lab.equipmentbooking.repository.EquipmentRepository;
import com.lab.equipmentbooking.repository.UserRepository;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@SuppressWarnings("null")
class BookingConcurrencyIT {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EquipmentRepository equipmentRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private BookingCancelRepository bookingCancelRepository;

    @Autowired
    private UserRepository userRepository;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    private Long testEquipmentId;
    private final List<Long> createdUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        createdUserIds.clear();

        String uniqueCode = "AT05-EQ-" + System.currentTimeMillis();
        Equipment equipment = Equipment.builder()
                .equipmentCode(uniqueCode)
                .name("GPU Workstation Concurrency Test")
                .location("Lab B1 - Rack 01")
                .description("Thiet bi tao tu dong cho bai test concurrency")
                .status(EquipmentStatus.AVAILABLE)
                .build();

        testEquipmentId = equipmentRepository.save(equipment).getId();
    }

    @AfterEach
    void tearDown() {
        if (testEquipmentId != null) {
            List<Booking> bookings = bookingRepository.findAllWithFilters(
                    testEquipmentId, null, null, null, null);
            List<Long> bookingIds = bookings.stream().map(Booking::getId).toList();

            if (!bookingIds.isEmpty()) {
                List<BookingCancellation> cancellations =
                        bookingCancelRepository.findAllByBookingIdIn(bookingIds);
                bookingCancelRepository.deleteAll(cancellations);
                bookingRepository.deleteAllById(bookingIds);
            }

            equipmentRepository.deleteById(testEquipmentId);
            testEquipmentId = null;
        }

        if (!createdUserIds.isEmpty()) {
            userRepository.deleteAllById(createdUserIds);
            createdUserIds.clear();
        }
    }

    @Test
    @DisplayName("AT-05: 5 request dong thoi cung thiet bi va khung gio -> dung 1 thanh cong (201), 4 trung lich (409)")
    void at05_fiveConcurrentBookingsOnSameSlot_onlyOneSucceeds() throws Exception {
        int threadCount = 5;
        String suffix = String.valueOf(System.currentTimeMillis());

        List<String> memberTokens = new ArrayList<>();
        for (int i = 1; i <= threadCount; i++) {
            String token = registerAndLoginMember(
                    "at05_u" + i + "_" + suffix,
                    "Pass123456",
                    "AT05 Member " + i);
            memberTokens.add(token);
        }

        LocalDateTime startTime = LocalDateTime.now()
                .plusDays(1)
                .withHour(10)
                .withMinute(0)
                .withSecond(0)
                .withNano(0);
        LocalDateTime endTime = startTime.plusHours(2);

        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        AtomicInteger createdCount = new AtomicInteger(0);
        AtomicInteger conflictCount = new AtomicInteger(0);
        AtomicInteger otherCount = new AtomicInteger(0);
        List<String> logs = new CopyOnWriteArrayList<>();

        try {
            for (int i = 0; i < threadCount; i++) {
                final int requestIndex = i + 1;
                final String token = memberTokens.get(i);

                executor.submit(() -> {
                    try {
                        BookingCreationRequest payload = BookingCreationRequest.builder()
                                .equipmentId(testEquipmentId)
                                .startTime(startTime)
                                .endTime(endTime)
                                .purpose("AT-05 Concurrency Test - Request #" + requestIndex)
                                .build();

                        readyLatch.countDown();
                        startLatch.await();

                        long beginMs = System.currentTimeMillis();
                        HttpResponse<String> response = sendJsonRequest(
                                "POST", "/bookings", token, payload);
                        long elapsedMs = System.currentTimeMillis() - beginMs;

                        int status = response.statusCode();
                        if (status == 201) {
                            createdCount.incrementAndGet();
                        } else if (status == 409) {
                            conflictCount.incrementAndGet();
                        } else {
                            otherCount.incrementAndGet();
                        }

                        logs.add(String.format(
                                "Request #%d -> HTTP %d (%d ms) | body=%s",
                                requestIndex, status, elapsedMs, response.body()));
                    } catch (Exception e) {
                        otherCount.incrementAndGet();
                        logs.add("Request #" + requestIndex + " -> EXCEPTION: " + e.getMessage());
                    } finally {
                        doneLatch.countDown();
                    }
                });
            }

            assertTrue(readyLatch.await(15, TimeUnit.SECONDS), "Cac luong khong san sang kip thoi gian");
            startLatch.countDown();
            assertTrue(doneLatch.await(30, TimeUnit.SECONDS), "Cac luong chay qua thoi gian cho phep");
        } finally {
            executor.shutdownNow();
        }

        System.out.println("\n=== KET QUA KIEM THU DONG THOI AT-05 ===");
        logs.stream().sorted().forEach(System.out::println);
        System.out.printf("Tong ket: 201 CREATED = %d | 409 CONFLICT = %d | KHAC = %d%n",
                createdCount.get(), conflictCount.get(), otherCount.get());

        assertEquals(0, otherCount.get(), "Co request loi bat thuong:\n" + String.join("\n", logs));
        assertEquals(1, createdCount.get(), "Phai co DUNG 1 request dat lich thanh cong (201)");
        assertEquals(4, conflictCount.get(), "Phai co DUNG 4 request bi chan trung lich (409)");

        List<Booking> savedBookings = bookingRepository.findAllWithFilters(
                testEquipmentId, null, BookingStatus.CONFIRMED, null, null);
        assertEquals(1, savedBookings.size(), "Trong MySQL chi duoc ton tai DUNG 1 ban ghi CONFIRMED");
    }

    @Test
    @DisplayName("Double-Cancel: 2 request dong thoi huy cung 1 booking -> dung 1 thanh cong (200), 1 bi chan (409)")
    void concurrentCancelOnSameBooking_onlyOneSucceeds() throws Exception {
        String suffix = String.valueOf(System.currentTimeMillis());
        String memberToken = registerAndLoginMember(
                "cancel_u_" + suffix, "Pass123456", "Cancel Test Member");

        LocalDateTime startTime = LocalDateTime.now()
                .plusDays(2)
                .withHour(14)
                .withMinute(0)
                .withSecond(0)
                .withNano(0);
        BookingCreationRequest createPayload = BookingCreationRequest.builder()
                .equipmentId(testEquipmentId)
                .startTime(startTime)
                .endTime(startTime.plusHours(1))
                .purpose("Booking dung de test huy dong thoi")
                .build();

        HttpResponse<String> createResponse = sendJsonRequest(
                "POST", "/bookings", memberToken, createPayload);
        assertEquals(201, createResponse.statusCode(), "Tao booking ban dau that bai");

        Long bookingId = objectMapper.readTree(createResponse.body())
                .path("result").path("id").asLong();

        int threadCount = 2;
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        AtomicInteger okCount = new AtomicInteger(0);
        AtomicInteger conflictCount = new AtomicInteger(0);
        AtomicInteger otherCount = new AtomicInteger(0);
        List<String> logs = new CopyOnWriteArrayList<>();

        try {
            for (int i = 0; i < threadCount; i++) {
                final int reqIdx = i + 1;
                executor.submit(() -> {
                    try {
                        BookingCancelRequest cancelPayload = BookingCancelRequest.builder()
                                .reason("Double click cancel #" + reqIdx)
                                .build();

                        readyLatch.countDown();
                        startLatch.await();

                        HttpResponse<String> resp = sendJsonRequest(
                                "PATCH",
                                "/bookings/" + bookingId + "/cancel",
                                memberToken,
                                cancelPayload);

                        int status = resp.statusCode();
                        if (status == 200) {
                            okCount.incrementAndGet();
                        } else if (status == 409) {
                            conflictCount.incrementAndGet();
                        } else {
                            otherCount.incrementAndGet();
                        }
                        logs.add("Cancel #" + reqIdx + " -> HTTP " + status + " | body=" + resp.body());
                    } catch (Exception e) {
                        otherCount.incrementAndGet();
                        logs.add("Cancel #" + reqIdx + " -> EXCEPTION: " + e.getMessage());
                    } finally {
                        doneLatch.countDown();
                    }
                });
            }

            assertTrue(readyLatch.await(15, TimeUnit.SECONDS));
            startLatch.countDown();
            assertTrue(doneLatch.await(30, TimeUnit.SECONDS));
        } finally {
            executor.shutdownNow();
        }

        System.out.println("\n=== KET QUA KIEM THU DOUBLE-CANCEL ===");
        logs.stream().sorted().forEach(System.out::println);

        assertEquals(0, otherCount.get(), "Co loi bat thuong:\n" + String.join("\n", logs));
        assertEquals(1, okCount.get(), "Chi dung 1 request huy thanh cong (200)");
        assertEquals(1, conflictCount.get(), "Request huy thu 2 phai bi chan (409)");

        List<BookingCancellation> cancellations =
                bookingCancelRepository.findAllByBookingIdIn(List.of(bookingId));
        assertEquals(1, cancellations.size(), "Trong bang booking_cancellations chi duoc co DUNG 1 ban ghi");
    }

    private String baseUrl(String path) {
        return "http://localhost:" + port + "/api/v1" + path;
    }

    private HttpResponse<String> sendJsonRequest(
            String method,
            String path,
            String bearerToken,
            Object body) throws Exception {

        String jsonBody = (body == null) ? "" : objectMapper.writeValueAsString(body);

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl(path)))
                .header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(jsonBody));

        if (bearerToken != null && !bearerToken.isBlank()) {
            builder.header("Authorization", "Bearer " + bearerToken);
        }

        return httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String registerAndLoginMember(String username, String password, String fullName) throws Exception {
        RegisterRequest registerRequest = RegisterRequest.builder()
                .username(username)
                .password(password)
                .fullName(fullName)
                .build();

        HttpResponse<String> registerResponse = sendJsonRequest(
                "POST", "/auth/register", null, registerRequest);
        assertEquals(201, registerResponse.statusCode(),
                "Dang ky member that bai: " + registerResponse.body());

        JsonNode registerJson = objectMapper.readTree(registerResponse.body());
        long userId = registerJson.path("result").path("id").asLong();
        createdUserIds.add(userId);

        AuthenticationRequest loginRequest = AuthenticationRequest.builder()
                .username(username)
                .password(password)
                .build();

        HttpResponse<String> loginResponse = sendJsonRequest(
                "POST", "/auth/login", null, loginRequest);
        assertEquals(200, loginResponse.statusCode(),
                "Dang nhap member that bai: " + loginResponse.body());

        JsonNode loginJson = objectMapper.readTree(loginResponse.body());
        return loginJson.path("result").path("token").asText();
    }
}
