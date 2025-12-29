package com.villageconnect.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.List;

@Service
@Slf4j
public class SmsService {

    @Value("${app.fast2sms.api-key}")
    private String apiKey;

    private final RestTemplate restTemplate;
    private static final String FAST2SMS_URL = "https://www.fast2sms.com/dev/bulkV2";

    public SmsService() {
        this.restTemplate = new RestTemplate();
    }

    public void sendSms(List<String> phoneNumbers, String message) {
        if (apiKey == null || apiKey.trim().isEmpty()) {
            log.warn("Fast2SMS API Key is missing. SMS not sent. Message was: {}", message);
            return;
        }

        try {
            String numbersCommaSeparated = String.join(",", phoneNumbers);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.set("authorization", apiKey);

            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("route", "v3");
            body.add("sender_id", "TXTIND");
            body.add("message", message);
            body.add("language", "english");
            body.add("flash", "0");
            body.add("numbers", numbersCommaSeparated);

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

            ResponseEntity<String> response = restTemplate.postForEntity(FAST2SMS_URL, request, String.class);
            log.info("SMS Sent. Response: {}", response.getBody());
        } catch (Exception e) {
            log.error("Failed to send SMS via Fast2SMS: {}", e.getMessage());
        }
    }
}
