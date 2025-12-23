package com.villageconnect.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.util.UUID;

@Service
public class MinioService {

    private final S3Client s3Client;

    @Value("${minio.endpoint}")
    private String endpoint;

    public MinioService(S3Client s3Client) {
        this.s3Client = s3Client;
    }

    public String uploadFile(String bucketName, MultipartFile file) throws IOException {
        try {
            try {
                s3Client.headBucket(software.amazon.awssdk.services.s3.model.HeadBucketRequest.builder().bucket(bucketName).build());
            } catch (Exception e) {
                System.out.println("MINIO: Bucket '" + bucketName + "' not found, creating...");
                s3Client.createBucket(software.amazon.awssdk.services.s3.model.CreateBucketRequest.builder().bucket(bucketName).build());
                String policy = "{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [\n    {\n      \"Effect\": \"Allow\",\n      \"Principal\": \"*\",\n      \"Action\": [\"s3:GetObject\"],\n      \"Resource\": [\"arn:aws:s3:::%s/*\"]\n    }\n  ]\n}".formatted(bucketName);
                s3Client.putBucketPolicy(software.amazon.awssdk.services.s3.model.PutBucketPolicyRequest.builder().bucket(bucketName).policy(policy).build());
            }

            // Generate a unique file name to avoid collisions
            String originalFilename = file.getOriginalFilename();
            String extension = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }
            String fileName = UUID.randomUUID().toString() + extension;

            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(fileName)
                    .contentType(file.getContentType())
                    .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromInputStream(file.getInputStream(), file.getSize()));

            // Return the public URL
            return String.format("%s/%s/%s", endpoint, bucketName, fileName);
        } catch (Exception e) {
            System.err.println("MINIO UPLOAD ERROR for bucket '" + bucketName + "': " + e.getMessage());
            e.printStackTrace();
            // Return null so the main operation (grievance/equipment) still succeeds without photo
            return null;
        }
    }

    public void deleteFile(String bucketName, String fileName) {
        DeleteObjectRequest deleteObjectRequest = DeleteObjectRequest.builder()
                .bucket(bucketName)
                .key(fileName)
                .build();

        s3Client.deleteObject(deleteObjectRequest);
    }
}
