import {useState} from 'react';
import {message} from 'antd';
import {useCommonMutations} from "../query/mutations/useCommonMutations";

type OPTIONS = {
    createUrl?: string,
    updateUrl?: string,
    deleteUrl?: string,
}

type UseDeleteHandlerProps = {
    moduleName: string;
    options?: OPTIONS;
    refetch: () => void;
    successMessage?: string;
};


export function useDeleteHandler<T extends { _id: string }>({
                                                                moduleName,
                                                                options,
                                                                refetch,
                                                                successMessage = "Deleted successfully",
                                                            }: UseDeleteHandlerProps) {
    const [deleting, setDeleting] = useState<string>('');

    const {useDeleteMutation} = useCommonMutations<T>(moduleName, options);
    const deleteMutation = useDeleteMutation();

    const onDelete = (id: string) => {
        setDeleting(id);
        deleteMutation.mutate({_id: id}, {
            onError(error: any) {
                const errorMessage = error?.response?.data?.message;
                message.error(errorMessage || "Something went wrong");
                setDeleting('');
            },
            onSuccess: async () => {
                setDeleting('');
                message.success(successMessage);
                refetch();
            },
        });
    };

    return {onDelete, deleting};
}
