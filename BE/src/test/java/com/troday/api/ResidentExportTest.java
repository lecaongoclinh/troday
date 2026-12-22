package com.troday.api;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.troday.api.dto.Actor;
import com.troday.api.dto.OperationContext;
import com.troday.api.exception.DomainException;
import com.troday.api.exception.Failure;
import com.troday.api.repository.jdbc.ResidentQueries;
import com.troday.api.repository.projection.ResidentExport;
import com.troday.api.service.ResidentService;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

class ResidentExportTest {
    private final ResidentQueries queries = mock(ResidentQueries.class);
    private final ResidentService service =
            new ResidentService(null, null, null, null, queries, null, null);
    private final OperationContext owner =
            new OperationContext(new Actor(7L, 1L, false), Map.of(), null);

    @Test
    void requiresOwnedHouseBeforeReadingOccupants() {
        assertThatThrownBy(() -> service.exportCsv(owner))
                .isInstanceOfSatisfying(DomainException.class,
                        e -> assertThat(e.failure()).isEqualTo(Failure.INVALID_INPUT));
        verifyNoInteractions(queries);
        assertThatThrownBy(() -> service.exportCsv(owner.withParameter("houseId", "9")))
                .isInstanceOfSatisfying(DomainException.class,
                        e -> assertThat(e.failure()).isEqualTo(Failure.NOT_FOUND));
        verify(queries).findExportHouse(7L, 9L);
        verifyNoMoreInteractions(queries);
    }

    @Test
    void writesHouseMetadataContactsDatesAndSafeNumberedRows() {
        when(queries.findExportHouse(7L, 12L))
                .thenReturn(Optional.of(new ResidentExport("Nhà An", "12 Đường A, Hà Nội")));
        when(queries.findActiveOccupantsForExport(7L, 12L, null, ""))
                .thenReturn(List.of(
                        new ResidentExport.Occupant("HD-01", "P101", "Lê An", true,
                                LocalDate.of(2026, 1, 2), "0901234567", "an@example.test",
                                LocalDate.of(2000, 12, 31), "FEMALE", LocalDate.of(2027, 1, 1)),
                        new ResidentExport.Occupant("HD-01", "P101", "=1+1", false,
                                null, null, null, null, null, null)));
        String csv = new String(service.exportCsv(owner.withParameter("houseId", "12")),
                StandardCharsets.UTF_8);
        assertThat(csv).startsWith("\uFEFF\"DANH SÁCH NGƯỜI ĐANG Ở\"")
                .contains("\"Nhà trọ\",\"Nhà An\"", "\"Địa chỉ\",\"12 Đường A, Hà Nội\"",
                        "\"Tổng số người\",\"2\"", "\"STT\",\"Mã hợp đồng\",\"Phòng\"",
                        "\"1\",\"HD-01\",\"P101\",\"Lê An\",\"Đại diện hợp đồng\",\"02/01/2026\"",
                        "\"0901234567\",\"an@example.test\",\"31/12/2000\",\"Nữ\",\"01/01/2027\"",
                        "\"2\",\"HD-01\",\"P101\",\"'=1+1\",\"Thành viên\"");
    }
}
