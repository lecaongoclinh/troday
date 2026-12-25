package com.troday.api.repository;

import com.troday.api.entity.RentalHouse;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface RentalHouseRepository extends JpaRepository<RentalHouse, Long> {
    List<RentalHouse> findByLandlordId(Long landlordId);

    interface PostHouse {
        RentalHouse getHouse();
        String getLandlordName();
    }

    @Query("""
            select h as house, u.fullName as landlordName
            from RentalHouse h left join User u on u.id = h.landlordId
            where h.id = ?1
            """)
    Optional<PostHouse> findPostHouse(Long houseId);
}
