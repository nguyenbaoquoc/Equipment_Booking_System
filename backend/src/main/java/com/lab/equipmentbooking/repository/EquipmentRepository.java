package com.lab.equipmentbooking.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.lab.equipmentbooking.constant.EquipmentStatus;
import com.lab.equipmentbooking.entity.Equipment;

import jakarta.persistence.LockModeType;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

    boolean existsByEquipmentCode(String equipmentCode);

    Optional<Equipment> findByEquipmentCode(String equipmentCode);

    List<Equipment> findAllByStatus(EquipmentStatus status);

    @Query("""
            SELECT e
            FROM Equipment e
            WHERE (:status IS NULL OR e.status = :status)
              AND (:keyword IS NULL
                   OR LOWER(e.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(e.equipmentCode) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    List<Equipment> searchEquipments(
            @Param("status") EquipmentStatus status,
            @Param("keyword") String keyword);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Equipment e WHERE e.id = :id")
    Optional<Equipment> findByIdForUpdate(@Param("id") Long id);
}
