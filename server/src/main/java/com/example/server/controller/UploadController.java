package com.example.server.controller;

import com.example.server.service.ProfileImageStorageService;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/uploads")
@CrossOrigin(origins = "http://localhost:4200")
public class UploadController {

    @Autowired
    private ProfileImageStorageService profileImageStorageService;

    @PostMapping("/profile-image")
    public Map<String, String> uploadProfileImage(@RequestParam("file") MultipartFile file) {
        return Map.of("url", profileImageStorageService.store(file));
    }
}
