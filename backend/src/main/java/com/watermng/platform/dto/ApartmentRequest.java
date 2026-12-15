package com.watermng.platform.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class ApartmentRequest {

    @NotBlank(message = "Apartment name is required")
    private String name;

    @NotBlank(message = "Apartment address is required")
    private String address;

    @NotNull(message = "Total flats is required")
    @Min(value = 1, message = "Total flats must be at least 1")
    private Integer totalFlats;

    // Getters and Setters

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public Integer getTotalFlats() {
        return totalFlats;
    }

    public void setTotalFlats(Integer totalFlats) {
        this.totalFlats = totalFlats;
    }
}
