package com.villageconnect.service;

import com.villageconnect.dto.request.LoginRequest;
import com.villageconnect.dto.request.RegisterRequest;
import com.villageconnect.dto.response.AuthResponse;
import com.villageconnect.entity.User;
import com.villageconnect.entity.Village;
import com.villageconnect.repository.UserRepository;
import com.villageconnect.repository.VillageRepository;
import com.villageconnect.security.JwtUtil;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.util.concurrent.TimeUnit;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final VillageRepository villageRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final StringRedisTemplate redisTemplate;

    public AuthService(UserRepository userRepository, VillageRepository villageRepository,
                       PasswordEncoder passwordEncoder, JwtUtil jwtUtil,
                       AuthenticationManager authenticationManager, UserDetailsService userDetailsService,
                       StringRedisTemplate redisTemplate) {
        this.userRepository = userRepository;
        this.villageRepository = villageRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.redisTemplate = redisTemplate;
    }

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByPhone(request.getPhone()).isPresent()) {
            throw new RuntimeException("Phone number is already registered");
        }

        Village village = null;

        if (request.getVillageId() != null) {
            // Flow 1: VILLAGER/FARMER selects an existing village from dropdown
            village = villageRepository.findById(request.getVillageId())
                    .orElseThrow(() -> new RuntimeException("Village not found"));
        } else if (request.getVillageName() != null && !request.getVillageName().isBlank()) {
            // Flow 2: PANCHAYAT_ADMIN registers a NEW village (data comes from Pincode API on frontend)
            village = new Village();
            village.setName(request.getVillageName());
            village.setDistrict(request.getDistrict());
            village.setState(request.getState());
            village.setBlock(request.getBlock());
            village.setPincode(request.getPincode());
            village = villageRepository.save(village);
        }

        User user = new User();
        user.setName(request.getName());
        user.setPhone(request.getPhone());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setVillage(village);

        User savedUser = userRepository.save(user);
        UserDetails userDetails = userDetailsService.loadUserByUsername(savedUser.getPhone());
        String jwt = jwtUtil.generateToken(userDetails);
        String refreshToken = jwtUtil.generateRefreshToken(userDetails);

        // Save Refresh Token in Redis for 7 Days
        redisTemplate.opsForValue().set("RT:" + savedUser.getPhone(), refreshToken, 7, TimeUnit.DAYS);

        return AuthResponse.builder()
                .token(jwt)
                .refreshToken(refreshToken)
                .userId(savedUser.getId())
                .name(savedUser.getName())
                .role(savedUser.getRole().name())
                .villageId(village != null ? village.getId() : null)
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getPhone(), request.getPassword())
        );

        User user = userRepository.findByPhone(request.getPhone())
                .orElseThrow(() -> new RuntimeException("User not found"));

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getPhone());
        String jwt = jwtUtil.generateToken(userDetails);
        String refreshToken = jwtUtil.generateRefreshToken(userDetails);

        // Save/Update Refresh Token in Redis for 7 Days
        redisTemplate.opsForValue().set("RT:" + user.getPhone(), refreshToken, 7, TimeUnit.DAYS);

        return AuthResponse.builder()
                .token(jwt)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .name(user.getName())
                .role(user.getRole().name())
                .villageId(user.getVillage() != null ? user.getVillage().getId() : null)
                .build();
    }

    public AuthResponse refreshToken(String refreshToken) {
        String phone = jwtUtil.extractUsername(refreshToken);
        
        // 1. Check if token exists in Redis
        String storedToken = redisTemplate.opsForValue().get("RT:" + phone);
        if (storedToken == null || !storedToken.equals(refreshToken)) {
            throw new RuntimeException("Refresh token is invalid or has been revoked");
        }

        UserDetails userDetails = userDetailsService.loadUserByUsername(phone);

        if (jwtUtil.validateToken(refreshToken, userDetails)) {
            String newAccessToken = jwtUtil.generateToken(userDetails);
            String newRefreshToken = jwtUtil.generateRefreshToken(userDetails); // Rolling refresh token

            // Save new refresh token in Redis
            redisTemplate.opsForValue().set("RT:" + phone, newRefreshToken, 7, TimeUnit.DAYS);

            User user = userRepository.findByPhone(phone).orElseThrow();

            return AuthResponse.builder()
                    .token(newAccessToken)
                    .refreshToken(newRefreshToken)
                    .userId(user.getId())
                    .name(user.getName())
                    .role(user.getRole().name())
                    .villageId(user.getVillage() != null ? user.getVillage().getId() : null)
                    .build();
        } else {
            throw new RuntimeException("Invalid or expired refresh token");
        }
    }

    public void logout(String phone) {
        // Delete refresh token from Redis
        redisTemplate.delete("RT:" + phone);
    }
}
