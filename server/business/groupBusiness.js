import { getGroupIdsData, getGroupDataId, getGroupNameData, changeGroupNameData, deleteGroupRepository } from '../data_access/groupRepository.js'; 

export async function getGroupIdsBusiness(user_id) {
    try {
        return await getGroupIdsData(user_id);
    } catch (err) {
        console.log(err.message);
        throw err;
    }
}

export async function getGroupBusiness(group_id, owner_id) {
    try {
        // No row means the group doesn't exist or isn't this user's: same answer either way.
        const names = await getGroupNameData(group_id, owner_id);
        if (names.length === 0) throw new Error('Group not found');

        let group_name = names[0].group_name;
        let temp_ids = await getGroupDataId(group_id, owner_id);
        let user_ids = [];

        temp_ids.map((id) => {
            user_ids.push(id.friend_id);
        });

        return {
            group_name,
            user_ids
        }
     } catch (err) {
        console.log(err.message);
        throw err;
    }
}

export async function changeGroupNameBusiness(id, newName, owner_id) {
    try {
        const name = typeof newName === 'string' ? newName.trim() : '';
        if (!name) throw new Error('Group name cannot be empty');

        return await changeGroupNameData(id, name, owner_id);
    } catch (err) {
        console.error(err.message);
        throw new Error(err.message);
    }
}

export async function deleteGroupBusiness(deleteGroupId, owner_id) {
    try {
        await deleteGroupRepository(deleteGroupId, owner_id);
    } catch (err) {
        console.log(err.message);
        throw err;
    }
}