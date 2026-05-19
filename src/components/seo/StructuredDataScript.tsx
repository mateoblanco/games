type StructuredDataValue =
  | string
  | number
  | boolean
  | null
  | ReadonlyArray<StructuredDataValue>
  | { [key: string]: StructuredDataValue };

type StructuredDataScriptProps = {
  data: StructuredDataValue | StructuredDataValue[];
};

const serializeStructuredData = (data: StructuredDataScriptProps["data"]) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

export default function StructuredDataScript({
  data,
}: StructuredDataScriptProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }}
    />
  );
}
