import { useEffect, useState } from "react";
import {
  Button,
  Form,
  Input,
  Switch,
  Radio,
  Flex,
  message,
  Row,
  Col,
  TreeSelect,
  Select,
  theme,
} from "antd";
import type { CheckboxGroupProps } from "antd/es/checkbox";
import type { UploadFile } from "antd";
import ImageUploader from "../ImageUploader.tsx";
import { useCommonMutations } from "../../../query/mutations/useCommonMutations.ts";
import mapErrors from "../../../utils/mapErrors.ts";
import { useGetCategories } from "../../../query/queries/useCategoryQuery.ts";
import { imageLinkGenerator } from "../../../helpers/imageLinkGenerator.ts";
import { useGetQuery } from "../../../query/queries/useGetQuery.ts";
import { useMessageApi } from "../../providers/MessageProvider.tsx";
import { ReactTextEditor } from "../ReactTextEditor.tsx";

type articlePayload = {
  _id?: string;
  title: string;
  excerpt?: string;
  content?: string | null;
  categories?: [
    {
      _id: string;
      name: string;
    }
  ];
  tags?: [
    {
      _id: string;
      name: string;
    }
  ];
  author?: [];
  status?: string;
  featured: boolean;
  show_table_of_content: boolean;
  pregnancy_weeks: number[];
  thumbnail_image?: string;
  cover_image?: string;
  cover_image_url?: string;
};

const statusOptions: CheckboxGroupProps<string>["options"] = [
  { label: "Draft", value: "draft" },
  { label: "Published", value: "published" },
];

export default function ArticleForm({
  data,
  refetch,
}: {
  data?: articlePayload | null;
  refetch?: (data: any) => void;
}) {
  const [form] = Form.useForm();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [thumbnailImage, setThumbnailImage] = useState<UploadFile[]>([]);
  const [coverImage, setCoverImage] = useState<UploadFile[]>([]);
  const [categoriesValue, setCategoriesValue] = useState<string[]>([]);
  const [mode, setMode] = useState<"Create" | "Edit">("Create");
  const { data: categoryOptions = [], isLoading: loadingCategory } =
    useGetCategories();
  const messageApi = useMessageApi();
  const { token } = theme.useToken();
  const [page, setPage] = useState(1);
  const [tagOptions, setTagOptions] = useState<any[]>([]);
  const {
    data: tagData = [],
    isLoading: loadingTags,
    pagination: tagsPagination,
  } = useGetQuery("/tags", {
    page,
    limit: 10,
    sortField: null,
    sortOrder: null,
  });
  // const filteredOptions = OPTIONS.filter((o) => !selectedItems.includes(o));

  const weekOptions = Array.from({ length: 42 }, (_, i) => ({
    label: `Week ${i + 1}`,
    value: i + 1,
  }));

  useEffect(() => {
    if (Array.isArray(tagData) && tagData.length > 0) {
      setTagOptions((prev) => {
        if (page === 1) {
          return tagData;
        } else {
          const ids = new Set(prev.map((t) => t._id));
          const newOnes = tagData.filter(
            (t: { _id: string; name: string }) => !ids.has(t._id)
          );
          return [...prev, ...newOnes];
        }
      });
    }
  }, [tagData, page]); // Add 'page' to dependencies

  useEffect(() => {
    if (data && Object.keys(data).length) {
      setMode("Edit");
      form.setFieldsValue(data);
      // if (data.image) setCoverImage([{uid: '-1', name: 'image.png', status: 'done', url: `${API_BASE_URL}/${data.image}`}]);
      if (data.cover_image)
        setCoverImage([
          {
            uid: "-1",
            name: "image.png",
            status: "done",
            url: imageLinkGenerator(data.cover_image) ?? "",
          },
        ]);
      if (data.thumbnail_image)
        setThumbnailImage([
          {
            uid: "-1",
            name: "image.png",
            status: "done",
            url: imageLinkGenerator(data.thumbnail_image) ?? "",
          },
        ]);

      // if (data.categories) setCategoriesValue(Array.isArray(data.categories) ? data.categories : [data.categories]);
      // else setCategoriesValue([]);
      setContent(data.content || "");
    } else {
      setMode("Create");
    }
  }, [data]);

  useEffect(() => {
    if (
      mode === "Edit" &&
      data &&
      categoryOptions.length > 0 &&
      tagOptions.length > 0
    ) {
      form.setFieldsValue({
        ...data,
        category_ids: (data.categories || []).map((c) => c._id),
        tag_ids: (data.tags || []).map((t) => t._id),
      });

      setCategoriesValue((data.categories || []).map((c) => c._id));
    }
  }, [data, categoryOptions, tagOptions, mode]);

  // useEffect(() => {
  //   if (!open) {
  //     resetForm();
  //     onClose?.();
  //     setMode('Create');
  //   }
  // }, [open])
  const onCategoryChange = (value: string[]) => setCategoriesValue(value);

  const { useCreateMutation, useUpdateMutation } =
    useCommonMutations<articlePayload>("articles");
  const createMutation = useCreateMutation();
  const updateMutation = useUpdateMutation();

  const onsubmit = (values: any) => {
    setLoading(true);
    const payload = {
      ...values,
    };
    if (values.category_ids) payload.categories = values.category_ids;
    if (values.tag_ids) payload.tags = values.tag_ids;
    if (thumbnailImage[0]?.response?.file)
      payload.thumbnail_image = thumbnailImage[0]?.response?.file;
    if (coverImage[0]?.response?.file)
      payload.cover_image = coverImage[0]?.response?.file;
    if (data?._id) payload._id = data?._id;

    delete payload.category_ids;
    delete payload.tag_ids;

    const mutation = mode === "Edit" ? updateMutation : createMutation;
    // console.log("👉 ~ onsubmit ~ payload:", payload);

    mutation.mutate(payload, {
      onSuccess: (response) => {
        const data = response?.data?.data || response?.data || response || {};
        messageApi
          .success(data.message || "Articles saved successfully.")
          .then(() => {});
        mode !== "Edit" && resetForm();
        refetch?.(data);
      },
      onError: (error: any) => {
        const { errors, message: errorMessage } = mapErrors(error);
        if (errors) form.setFields(errors);
        message.error(
          errorMessage || `Article ${mode} Failed. Please try again.`
        );
      },
      onSettled: () => setLoading(false),
    });
  };

  const resetForm = () => {
    form?.resetFields();
    setCoverImage([]);
  };

  return (
    <>
      <Form
        name="article"
        layout="vertical"
        autoComplete="off"
        validateTrigger="onBlur"
        form={form}
        style={{ maxWidth: "100%" }}
        onFinish={onsubmit}
        encType={"multipart/form-data"}
      >
        <div>
          <Flex gap="middle">
            <Form.Item
              label="Title:"
              name="title"
              rules={[
                { required: true, message: "Article Title Field is required!" },
              ]}
              style={{ flexGrow: 1 }}
            >
              <Input placeholder="name" size="large" />
            </Form.Item>
          </Flex>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                label="Category"
                name="category_ids"
                // rules={[{required: true}]}
              >
                <TreeSelect
                  className="w-full"
                  showSearch
                  value={categoriesValue}
                  placeholder="Select a category"
                  allowClear
                  onChange={onCategoryChange}
                  treeData={categoryOptions}
                  /*treeData={
                        mode === 'Edit' && data?._id
                          ? disableSelfAndDescendants(categoryOptions, data._id)
                          : categoryOptions
                      }*/
                  multiple={true}
                  fieldNames={{
                    label: "name",
                    value: "_id",
                    children: "children",
                  }}
                  loading={loadingCategory}
                  disabled={loadingCategory}
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Tag"
                name="tag_ids"
                // rules={[{required: true}]}
              >
                <Select
                  mode={"multiple"}
                  className="w-full"
                  placeholder="Tags"
                  options={tagOptions}
                  // options={filteredOptions.map((item) => ({
                  //   value: item,
                  //   label: item,
                  // }))}
                  fieldNames={{ label: "name", value: "_id" }}
                  loading={loadingTags}
                  disabled={loadingTags}
                  onPopupScroll={(e) => {
                    const target = e.target as HTMLElement;
                    if (
                      target.scrollTop + target.offsetHeight ===
                      target.scrollHeight
                    ) {
                      if (tagsPagination && page < tagsPagination.last_page) {
                        setPage((prev) => prev + 1);
                      }
                    }
                  }}
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Pregnancy Weeks"
                name="pregnancy_weeks"
                rules={[
                  // {required: true, message: 'Please select at least one pregnancy week!'},
                  {
                    validator: (_, value) => {
                      if (value && value.length > 0) {
                        const invalidWeeks = value.filter(
                          (week: number) => week < 1 || week > 42
                        );
                        if (invalidWeeks.length > 0) {
                          return Promise.reject(
                            "Weeks must be between 1 and 42"
                          );
                        }
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Select
                  mode="multiple"
                  placeholder="Select applicable pregnancy weeks"
                  options={weekOptions}
                  size="large"
                  maxTagCount="responsive"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Excerpt:" name="excerpt">
            <Input.TextArea
              placeholder="excerpt"
              showCount
              maxLength={300}
              rows={3}
              size="large"
            />
          </Form.Item>

          <Form.Item
            label="Content:"
            name="content"
            style={{ background: token.colorBgContainer }}
          >
            <ReactTextEditor
              content={content}
              setContent={(rawContent) =>
                form.setFieldsValue({ content: rawContent })
              }
            />
          </Form.Item>

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={24} md={12} lg={12}>
              <Form.Item
                  label="Show Table of Content:"
                  style={{flexGrow: 1}}
                  name="show_table_of_content"
                  valuePropName="checked"
                  initialValue={true}
              >
                <Switch checkedChildren="Yes" unCheckedChildren="No"/>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={24} md={12} lg={12}>
              <Form.Item
                label="Status:"
                style={{ flexGrow: 1 }}
                name="status"
                initialValue={"draft"}
              >
                <Radio.Group
                  options={statusOptions}
                  optionType="button"
                  buttonStyle="solid"
                  size="large"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={12} lg={12}>
              <Form.Item
                label="Featured:"
                style={{ flexGrow: 1 }}
                name="featured"
                valuePropName="checked"
                initialValue={true}
              >
                <Switch checkedChildren="Yes" unCheckedChildren="No" />
              </Form.Item>
            </Col>
          </Row>

          <Row className="mb-4">
            {/*<Col span={12}>*/}
            {/*    <ImageUploader*/}
            {/*        label="Brand Logo:"*/}
            {/*        multiple={false}*/}
            {/*        maxCount={1}*/}
            {/*        allowedTypes={['image/webp', 'image/png', 'image/svg']}*/}
            {/*        maxSizeMB={2}*/}
            {/*        fileList={logo}*/}
            {/*        setFileList={setLogo}*/}
            {/*    />*/}
            {/*</Col>*/}
            <Col span={12}>
              <ImageUploader
                label="Thumbnail Image:"
                help="Recommended size: 1200x630"
                multiple={false}
                maxCount={1}
                maxSizeMB={4}
                fileList={thumbnailImage}
                setFileList={(d) => {
                  console.log(d);
                  setThumbnailImage(d);
                }}
              />
            </Col>

            <Col span={12}>
              <ImageUploader
                label="Cover Image:"
                help="Recommended size: 1920x1080"
                multiple={false}
                maxCount={1}
                maxSizeMB={10}
                fileList={coverImage}
                setFileList={(d) => {
                  console.log(d);
                  setCoverImage(d);
                }}
              />
            </Col>
          </Row>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              Submit
            </Button>
          </Form.Item>
        </div>
      </Form>
    </>
  );
}
