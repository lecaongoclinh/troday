package com.troday.api.service;

import com.troday.api.repository.jdbc.ExpiryQueries;

import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@org.springframework.stereotype.Service
public class ExpiryService {
    private final ExpiryQueries queries;

    private final FileService files;

    public ExpiryService(FileService files, ExpiryQueries queries) {

        this.files = files;
        this.queries = queries;
    }

    @Transactional
    public void expire() {

        queries.updateRoomViewingProposalsForExpire();
        queries.updateOccupantJoinRequestsForExpire();
        queries.updateContractChangeRequestsForExpire();
        queries.createContractExpiryReminders();
        for (Long contractId : queries.findContractsPastEndDate())
            queries.expireRentalContract(contractId);
        queries.updateInvoicesForExpire();
        queries.updateAuthSessionsForExpire();
        // No hard deletion of evidence, stay histories, contracts or active sessions.
        for (Long id : queries.findFilesForExpire())
            if (!files.referenced(id)) queries.updateFilesForExpire(id);
    }
}
