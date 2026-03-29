package com.example.server.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProfileImageStorageService {

    @Value("${app.upload-dir:uploads/profile-images}")
    private String uploadDir;

    @Value("${cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${cloudinary.api-key:}")
    private String apiKey;

    @Value("${cloudinary.api-secret:}")
    private String apiSecret;

    @Value("${app.public-base-url:http://localhost:8080}")
    private String publicBaseUrl;

    private Path uploadRoot;
    private Cloudinary cloudinary;

    @PostConstruct
    void init() throws IOException {
        uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(uploadRoot);

        if (hasCloudinaryConfig()) {
            cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", cloudName,
                    "api_key", apiKey,
                    "api_secret", apiSecret));
        }
    }

    public String store(MultipartFile file) {
        validate(file);

        if (cloudinary != null) {
            return uploadToCloudinary(file);
        }

        return storeLocally(file);
    }

    private boolean hasCloudinaryConfig() {
        return StringUtils.hasText(cloudName)
                && StringUtils.hasText(apiKey)
                && StringUtils.hasText(apiSecret);
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Please choose an image to upload");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new RuntimeException("Only image uploads are allowed");
        }
    }

    private String uploadToCloudinary(MultipartFile file) {
        try {
            Map<?, ?> response = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap("folder", "employee-management/profile-images"));
            Object secureUrl = response.get("secure_url");
            if (secureUrl == null) {
                throw new RuntimeException("Image upload did not return a URL");
            }
            return secureUrl.toString();
        } catch (IOException exception) {
            throw new RuntimeException("Could not upload image right now", exception);
        }
    }

    private String storeLocally(MultipartFile file) {
        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "profile-image" : file.getOriginalFilename());
        String fileName = UUID.randomUUID() + "-" + originalName.replace(" ", "-");
        Path target = uploadRoot.resolve(fileName).normalize();

        if (!target.startsWith(uploadRoot)) {
            throw new RuntimeException("Invalid upload path");
        }

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, target, StandardCopyOption.REPLACE_EXISTING);
            return publicBaseUrl + "/uploads/profile-images/" + fileName;
        } catch (IOException exception) {
            throw new RuntimeException("Could not store image right now", exception);
        }
    }
}
