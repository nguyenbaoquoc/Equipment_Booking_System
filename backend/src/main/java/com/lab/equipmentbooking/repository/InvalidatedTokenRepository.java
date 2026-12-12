package com.lab.equipmentbooking.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.lab.equipmentbooking.entity.InvalidatedToken;

public interface InvalidatedTokenRepository extends JpaRepository<InvalidatedToken, String> {

}
