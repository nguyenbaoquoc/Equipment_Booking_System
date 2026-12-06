package com.lab.equipmentbooking.mapper;

import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;

import com.lab.equipmentbooking.dto.request.equipment.EquipmentCreationRequest;
import com.lab.equipmentbooking.dto.request.equipment.EquipmentUpdateRequest;
import com.lab.equipmentbooking.dto.response.EquipmentResponse;
import com.lab.equipmentbooking.entity.Equipment;

@Mapper(componentModel = "spring")
public interface EquipmentMapper {

    @Mapping(target = "id", ignore = true)
    Equipment toEquipment(EquipmentCreationRequest request);

    EquipmentResponse toEquipmentResponse(Equipment equipment);

    // IGNORE giúp giữ nguyên giá trị cũ trong DB nếu trường tương ứng trong request bằng null
    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "equipmentCode", ignore = true)
    @Mapping(target = "status", ignore = true)
    void updateEquipment(@MappingTarget Equipment equipment, EquipmentUpdateRequest request);
}
