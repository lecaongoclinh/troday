import React from "react";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { allowed, endpoint } from "../api/catalog";
import { resourceEtag, type RecordValue } from "../api/types";
import { useApp } from "../contexts/AppContext";
import { viewingListActions } from "../features/resource-actions";
import type { RootStackParamList } from "../navigation/types";
import { InlineActions } from "./ManagementCard";
import { canRecordViewingAttendance, ViewingAttendanceActions } from "./ViewingAttendanceActions";
import { canDecideViewing, ViewingDecisionActions } from "./ViewingDecisionActions";

export function viewingActionsAvailable(viewing: RecordValue, viewerId?: string, role?: string, proposal = false) {
    return Boolean((!proposal && (canRecordViewingAttendance(viewing, viewerId, role)
        || canDecideViewing(viewing, viewerId, role)))
        || viewingListActions(viewing, viewerId, role, proposal).length);
}

export function ViewingActions({ viewing, proposal = false, navigation }: {
    viewing: RecordValue;
    proposal?: boolean;
    navigation: NativeStackNavigationProp<RootStackParamList>;
}) {
    const { user, role } = useApp();
    if (!user) return null;
    const actions = viewingListActions(viewing, user.id, role, proposal);
    const cancel = actions.find(action => action.id === 99);
    if (!proposal && cancel && canRecordViewingAttendance(viewing, user.id, role)) {
        return <ViewingAttendanceActions viewing={viewing} onCancel={() => navigation.navigate("Operation", {
            endpointId: cancel.id, params: cancel.params, title: cancel.title,
        })} />;
    }
    if (!proposal && canDecideViewing(viewing, user.id, role)) {
        return <ViewingDecisionActions key={String(viewing.rentalDecision)} viewing={viewing} />;
    }
    const available = actions.filter(action => allowed(endpoint(action.id), user.roles, role));
    return available.length ? <InlineActions actions={available.map(action => ({
        ...action,
        onPress: () => navigation.navigate("Operation", {
            endpointId: action.id, params: action.params, initial: action.initial, title: action.title,
            lockedFields: action.lockedFields, etag: resourceEtag(viewing),
        }),
    }))} /> : null;
}
