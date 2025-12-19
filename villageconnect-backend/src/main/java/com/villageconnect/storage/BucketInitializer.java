package com.villageconnect.storage;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.PutBucketPolicyRequest;

import java.util.List;

@Component
public class BucketInitializer {

    private static final Logger logger = LoggerFactory.getLogger(BucketInitializer.class);

    private final S3Client s3Client;

    @Value("${minio.buckets.grievance-photos}")
    private String grievancePhotosBucket;

    @Value("${minio.buckets.soil-cards}")
    private String soilCardsBucket;

    @Value("${minio.buckets.project-docs}")
    private String projectDocsBucket;

    @Value("${minio.buckets.equipment-photos}")
    private String equipmentPhotosBucket;

    public BucketInitializer(S3Client s3Client) {
        this.s3Client = s3Client;
    }

    @PostConstruct
    public void init() {
        List<String> buckets = List.of(grievancePhotosBucket, soilCardsBucket, projectDocsBucket, equipmentPhotosBucket);

        for (String bucket : buckets) {
            try {
                // Check if bucket exists
                s3Client.headBucket(HeadBucketRequest.builder().bucket(bucket).build());
                logger.info("Bucket already exists: {}", bucket);
            } catch (NoSuchBucketException e) {
                // Create bucket
                s3Client.createBucket(CreateBucketRequest.builder().bucket(bucket).build());
                logger.info("Created bucket: {}", bucket);

                // Set public read policy
                String policy = """
                        {
                          "Version": "2012-10-17",
                          "Statement": [
                            {
                              "Effect": "Allow",
                              "Principal": "*",
                              "Action": ["s3:GetObject"],
                              "Resource": ["arn:aws:s3:::%s/*"]
                            }
                          ]
                        }
                        """.formatted(bucket);

                s3Client.putBucketPolicy(PutBucketPolicyRequest.builder()
                        .bucket(bucket)
                        .policy(policy)
                        .build());
                logger.info("Set public-read policy on bucket: {}", bucket);
            } catch (Exception e) {
                logger.error("Error initializing bucket {}: {}", bucket, e.getMessage());
            }
        }
    }
}
