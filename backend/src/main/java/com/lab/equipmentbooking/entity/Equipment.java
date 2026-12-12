package com.lab.equipmentbooking.entity;

import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.constant.ValidationConstants;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "equipments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Equipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(nullable = false, unique = true, length = ValidationConstants.EQUIPMENT_CODE_MAX)
    String equipmentCode;

    @Column(nullable = false, length = ValidationConstants.EQUIPMENT_NAME_MAX)
    String name;

    @Column(nullable = false, length = ValidationConstants.LOCATION_MAX)
    String location;

    @Column(length = ValidationConstants.DESCRIPTION_MAX)
    String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    EquipmentStatus status;

    @PrePersist
    void prePersist() {
        if (status == null) {
            status = EquipmentStatus.AVAILABLE;
        }
    }
}