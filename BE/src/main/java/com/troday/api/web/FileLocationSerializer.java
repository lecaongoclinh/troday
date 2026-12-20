package com.troday.api.web;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.SerializerProvider;
import com.troday.api.dto.file.FileLocation;

import java.io.IOException;

public class FileLocationSerializer extends JsonSerializer<FileLocation> {
    @Override
    public Class<FileLocation> handledType() {
        return FileLocation.class;
    }

    @Override
    public void serialize(FileLocation location, JsonGenerator output, SerializerProvider provider)
            throws IOException {
        output.writeString(
                location.externalUrl() != null
                        ? location.externalUrl()
                        : "/api/v1/files/" + location.fileId() + "/content");
    }
}
