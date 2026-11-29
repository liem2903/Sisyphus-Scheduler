// groupRepository.js

import pool from "../data.js";

export async function getGroupIdsData(user_id) {
    let data = await pool.query('SELECT DISTINCT group_id FROM public.GROUP WHERE group_owner = $1', [user_id]);
    return data.rows;
}

// Every query keyed by group_id also matches group_owner, so a user can only touch their own groups.
export async function getGroupDataId(group_id, owner_id) {
    let data = await pool.query('SELECT friend_id FROM public.group WHERE group_id = $1 AND group_owner = $2', [group_id, owner_id]);
    return data.rows;
}

export async function getGroupNameData(group_id, owner_id) {
    let data = await pool.query('SELECT DISTINCT group_name FROM public.group WHERE group_id = $1 AND group_owner = $2', [group_id, owner_id]);
    return data.rows;
}

export async function changeGroupNameData(id, newName, owner_id) {
    try {
        const result = await pool.query('UPDATE public.group SET group_name = $1 WHERE group_id = $2 AND group_owner = $3', [newName, id, owner_id]);
        if (result.rowCount === 0) throw new Error('Group not found');
    } catch (err) {
        throw new Error(err.message);
    }
}

export async function deleteGroupRepository(deleteGroupId, owner_id) {
    try {
        const result = await pool.query('DELETE FROM public.group WHERE group_id = $1 AND group_owner = $2', [deleteGroupId, owner_id]);
        if (result.rowCount === 0) throw new Error('Group not found');
    } catch (err) {
        throw new Error(err.message);
    }
}