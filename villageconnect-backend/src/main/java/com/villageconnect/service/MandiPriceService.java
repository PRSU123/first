package com.villageconnect.service;

import com.villageconnect.dto.response.MandiPriceResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class MandiPriceService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final RestTemplate restTemplate;
    private static final String MANDI_CACHE_KEY = "mandi_prices_latest";

    @Value("${app.agmarknet.api-key:}")
    private String apiKey;

    // This is the Govt of India Mandi Prices dataset URL
    private static final String GOVT_API_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key={apiKey}&format=json&limit=50";

    public MandiPriceService(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
        this.restTemplate = new RestTemplate();
    }

    // Cron expression for every 10 minutes: "0 0/10 * * * ?"
    @Scheduled(cron = "0 0/10 * * * ?")
    public void fetchAndCacheMandiPrices() {
        fetchLivePrices();
    }

    private List<MandiPriceResponse> fetchLivePrices() {
        System.out.println("Fetching latest Mandi Prices from data.gov.in API...");
        
        if (apiKey == null || apiKey.isEmpty()) {
            System.out.println("API Key is missing! Please add mandi.api.key in application.properties.");
            return Collections.emptyList();
        }

        try {
            // Calling the real Government API
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("User-Agent", "Mozilla/5.0");
            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>(headers);

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    GOVT_API_URL,
                    HttpMethod.GET,
                    entity,
                    new ParameterizedTypeReference<Map<String, Object>>() {},
                    apiKey
            );

            List<MandiPriceResponse> livePrices = new ArrayList<>();
            Map<String, Object> body = response.getBody();
            
            if (body != null && body.containsKey("records")) {
                List<Map<String, Object>> records = (List<Map<String, Object>>) body.get("records");
                
                for (Map<String, Object> record : records) {
                    livePrices.add(MandiPriceResponse.builder()
                            .commodity(String.valueOf(record.get("commodity")))
                            .state(String.valueOf(record.get("state")))
                            .market(String.valueOf(record.get("market")))
                            .minPrice(new BigDecimal(String.valueOf(record.getOrDefault("min_price", 0))))
                            .maxPrice(new BigDecimal(String.valueOf(record.getOrDefault("max_price", 0))))
                            .modalPrice(new BigDecimal(String.valueOf(record.getOrDefault("modal_price", 0))))
                            .lastUpdated(LocalDateTime.now().toString())
                            .build());
                }
            }

            if (!livePrices.isEmpty()) {
                try {
                    redisTemplate.opsForValue().set(MANDI_CACHE_KEY, livePrices, 15, TimeUnit.MINUTES);
                    System.out.println("Real Mandi Prices cached successfully in Redis.");
                } catch (Exception e) {
                    System.err.println("Redis is down, couldn't cache live prices. Returning directly.");
                    e.printStackTrace();
                }
                return livePrices;
            } else {
                System.out.println("API returned empty records.");
                return Collections.emptyList();
            }

        } catch (Exception e) {
            System.err.println("Error fetching prices from Govt API: " + e.getMessage());
            e.printStackTrace();
            return Collections.emptyList();
        }
    }

    @SuppressWarnings("unchecked")
    public List<MandiPriceResponse> getLatestPrices() {
        try {
            // Try to get from Redis Cache first
            List<MandiPriceResponse> cachedPrices = (List<MandiPriceResponse>) redisTemplate.opsForValue().get(MANDI_CACHE_KEY);
            
            if (cachedPrices != null) {
                return cachedPrices;
            }

            // Cache miss fallback
            return fetchLivePrices();
        } catch (Exception e) {
            System.err.println("Redis connection failed! Bypassing cache and fetching from API directly.");
            return fetchLivePrices();
        }
    }
}
